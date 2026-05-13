import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { metersTable, rechargesTable } from "@workspace/db/schema";
import { eq, desc, sql } from "drizzle-orm";
import { requireAuth } from "../middleware/auth.js";
import { CreateRechargeBody } from "@workspace/api-zod";
import { vendMeter, vendMeterDirectly } from "../lib/stronpower.js";
import { getAppSetting } from "./settings.js";

const router: IRouter = Router();

function formatRecharge(r: any, meterNumber?: string) {
  return {
    id: r.id,
    meterId: r.meterId,
    meterNumber: meterNumber ?? r.meterNumber ?? "",
    userId: r.userId ?? null,
    amount: parseFloat(r.amount),
    units: parseFloat(r.units),
    token: r.token,
    paymentMethod: r.paymentMethod,
    paymentStatus: r.paymentStatus,
    phoneNumber: r.phoneNumber ?? null,
    createdAt: r.createdAt,
  };
}

// GET /recharges
router.get("/recharges", requireAuth, async (req, res) => {
  const currentUser = (req as any).user;
  const { meterId, userId, limit = "50" } = req.query;
  const limitNum = Math.min(parseInt(limit as string), 200);

  const results = await db
    .select({
      recharge: rechargesTable,
      meterNumber: metersTable.meterNumber,
    })
    .from(rechargesTable)
    .leftJoin(metersTable, eq(rechargesTable.meterId, metersTable.id))
    .where(
      currentUser.role === "admin"
        ? meterId
          ? eq(rechargesTable.meterId, parseInt(meterId as string))
          : userId
          ? eq(rechargesTable.userId, parseInt(userId as string))
          : undefined
        : eq(rechargesTable.userId, currentUser.id)
    )
    .orderBy(desc(rechargesTable.createdAt))
    .limit(limitNum);

  res.json(results.map(({ recharge, meterNumber }) => formatRecharge(recharge, meterNumber ?? undefined)));
});

// POST /recharges — calls real Stronpower API for token generation
router.post("/recharges", async (req, res) => {
  const parsed = CreateRechargeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", message: parsed.error.message });
    return;
  }

  const { meterNumber, amount, paymentMethod, phoneNumber } = parsed.data;

  // Find meter in our DB
  const [meter] = await db.select().from(metersTable)
    .where(eq(metersTable.meterNumber, meterNumber)).limit(1);

  if (!meter) {
    res.status(404).json({ error: "Not Found", message: "Meter not found" });
    return;
  }

  // Determine current user if authenticated
  let userId: number | null = null;
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    const { tokenStore } = await import("./auth.js");
    const uid = tokenStore.get(authHeader.slice(7));
    if (uid) userId = uid;
  }

  // Load Stronpower credentials from DB settings (fallback to env vars)
  const [stronApiUrl, stronCompany, stronUsername, stronPassword] = await Promise.all([
    getAppSetting("stron_api_url", process.env.STRON_API_URL),
    getAppSetting("stron_company", process.env.STRON_COMPANY),
    getAppSetting("stron_username", process.env.STRON_USERNAME),
    getAppSetting("stron_password", process.env.STRON_PASSWORD),
  ]);
  const stronCreds = {
    baseUrl: stronApiUrl || undefined,
    company: stronCompany || undefined,
    username: stronUsername || undefined,
    password: stronPassword || undefined,
  };

  // Call the real Stronpower API to generate a vending token
  // amount is in local currency (XAF), we vend by money
  let stronToken: string = "";
  let units: number = 0;
  let paymentStatus = "completed";
  let failureReason = "";

  try {
    // Use VendingMeter (registered) first; fall back to VendingMeterDirectly
    let stronResponse: any;
    try {
      stronResponse = await vendMeter({
        meterId: meterNumber,
        amount,
        isByUnit: false,
        creds: stronCreds,
      });
    } catch {
      stronResponse = await vendMeterDirectly({
        meterId: meterNumber,
        amount,
        creds: stronCreds,
      });
    }

    // Stronpower sometimes returns an array — unwrap it
    const resp = Array.isArray(stronResponse) ? stronResponse[0] : stronResponse;

    // Detect error responses: empty/missing Company_name or "Error" in Company_name field
    const companyName: string = resp?.Company_name ?? resp?.company_name ?? "";
    const isErrorResponse =
      companyName.toLowerCase().includes("error") ||
      companyName === "" ||
      (!resp?.Token && !resp?.token && !resp?.VendToken && !resp?.vendToken);

    if (isErrorResponse) {
      failureReason = companyName || "Invalid AMI credentials or meter not registered";
      throw new Error(failureReason);
    }

    // Extract token — Stronpower uses various field names
    const rawToken: string =
      resp?.Token ??
      resp?.token ??
      resp?.VendToken ??
      resp?.vendToken ??
      resp?.data?.Token ??
      resp?.data?.token ??
      "";

    if (!rawToken || rawToken.trim() === "") {
      throw new Error("AMI API returned empty token");
    }

    // Tokens are numeric strings — keep only digits and dashes, max 50 chars
    stronToken = rawToken.replace(/[^0-9\-]/g, "").slice(0, 50);

    if (!stronToken) {
      stronToken = rawToken.trim().slice(0, 50);
    }

    // Extract units credited
    units =
      parseFloat(
        resp?.Units ?? resp?.units ?? resp?.Credit ?? resp?.credit ??
        resp?.Total_unit ?? resp?.total_unit ?? "0"
      ) || amount / 500; // fallback: 1 m³ per 500 XAF

    paymentStatus = "completed";
  } catch (err: any) {
    paymentStatus = "failed";
    stronToken = "";
    units = 0;
    req.log?.error({ err: err?.message, failureReason }, "Stronpower vending failed");
  }

  // Build a unique token value for failed records to avoid unique constraint conflicts
  const tokenValue = paymentStatus === "completed"
    ? stronToken
    : `ERR-${meter.id}-${Date.now()}`.slice(0, 50);

  // Record the recharge in our DB
  const [recharge] = await db.insert(rechargesTable).values({
    meterId: meter.id,
    userId,
    amount: amount.toString(),
    units: units.toString(),
    token: tokenValue,
    paymentMethod,
    paymentStatus,
    phoneNumber: phoneNumber ?? null,
  }).returning();

  // Update meter balance in our DB if successful
  if (paymentStatus === "completed" && units > 0) {
    await db.update(metersTable)
      .set({
        balance: sql`${metersTable.balance} + ${units}`,
        status: "active",
      })
      .where(eq(metersTable.id, meter.id));
  }

  if (paymentStatus === "failed") {
    res.status(502).json({
      error: "Payment Failed",
      message: "Could not generate token from the AMI API. Please try again.",
      ...formatRecharge(recharge, meterNumber),
    });
    return;
  }

  res.status(201).json(formatRecharge(recharge, meterNumber));
});

// GET /recharges/:rechargeId
router.get("/recharges/:rechargeId", requireAuth, async (req, res) => {
  const rechargeId = parseInt(req.params.rechargeId);
  const currentUser = (req as any).user;

  const [result] = await db
    .select({ recharge: rechargesTable, meterNumber: metersTable.meterNumber })
    .from(rechargesTable)
    .leftJoin(metersTable, eq(rechargesTable.meterId, metersTable.id))
    .where(eq(rechargesTable.id, rechargeId))
    .limit(1);

  if (!result) {
    res.status(404).json({ error: "Not Found", message: "Recharge not found" });
    return;
  }

  if (currentUser.role !== "admin" && result.recharge.userId !== currentUser.id) {
    res.status(403).json({ error: "Forbidden", message: "Access denied" });
    return;
  }

  res.json(formatRecharge(result.recharge, result.meterNumber ?? undefined));
});

export default router;
