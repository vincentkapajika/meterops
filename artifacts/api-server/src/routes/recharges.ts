import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { metersTable, rechargesTable, usersTable } from "@workspace/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { requireAuth } from "../middleware/auth.js";
import { CreateRechargeBody } from "@workspace/api-zod";
import crypto from "crypto";

const router: IRouter = Router();

const PRICE_PER_UNIT = 500; // currency per cubic meter

function generateToken(): string {
  const num = crypto.randomInt(10000000, 99999999);
  const num2 = crypto.randomInt(10000000, 99999999);
  const num3 = crypto.randomInt(100000, 999999);
  return `${num}-${num2}-${num3}`;
}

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

// POST /recharges
router.post("/recharges", async (req, res) => {
  const parsed = CreateRechargeBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", message: parsed.error.message });
    return;
  }

  const { meterNumber, amount, paymentMethod, phoneNumber } = parsed.data;

  // Find meter
  const [meter] = await db.select().from(metersTable)
    .where(eq(metersTable.meterNumber, meterNumber)).limit(1);

  if (!meter) {
    res.status(404).json({ error: "Not Found", message: "Meter not found" });
    return;
  }

  // Calculate units from amount
  const units = amount / PRICE_PER_UNIT;
  const token = generateToken();

  // Determine current user if authenticated
  let userId: number | null = null;
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    const { tokenStore } = await import("./auth.js");
    const uid = tokenStore.get(authHeader.slice(7));
    if (uid) userId = uid;
  }

  // For mobile money / card, simulate payment processing (set status to completed)
  const paymentStatus = "completed";

  const [recharge] = await db.insert(rechargesTable).values({
    meterId: meter.id,
    userId,
    amount: amount.toString(),
    units: units.toString(),
    token,
    paymentMethod,
    paymentStatus,
    phoneNumber: phoneNumber ?? null,
  }).returning();

  // Update meter balance
  await db.update(metersTable)
    .set({
      balance: sql`${metersTable.balance} + ${units}`,
      status: "active",
    })
    .where(eq(metersTable.id, meter.id));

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
