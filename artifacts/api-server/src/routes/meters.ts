import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { metersTable, usersTable, readingsTable, rechargesTable } from "@workspace/db/schema";
import { eq, and, desc, gte, sql } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { CreateMeterBody, UpdateMeterBody, AssignMeterBody } from "@workspace/api-zod";
import { clearTamperDirectly, queryMeterInfo, queryMeterCredit, remoteSwitch } from "../lib/stronpower.js";

const router: IRouter = Router();

function formatMeter(meter: any, user?: any) {
  return {
    id: meter.id,
    meterNumber: meter.meterNumber,
    location: meter.location,
    status: meter.status,
    errorCode: meter.errorCode ?? null,
    errorMessage: meter.errorMessage ?? null,
    balance: parseFloat(meter.balance ?? "0"),
    totalConsumption: parseFloat(meter.totalConsumption ?? "0"),
    userId: meter.userId ?? null,
    userName: user?.name ?? null,
    lastReading: meter.lastReading ? parseFloat(meter.lastReading) : null,
    lastReadingAt: meter.lastReadingAt ?? null,
    thresholdAlert: meter.thresholdAlert ? parseFloat(meter.thresholdAlert) : null,
    createdAt: meter.createdAt,
  };
}

// GET /meters
router.get("/meters", requireAuth, async (req, res) => {
  const currentUser = (req as any).user;
  const { userId, status } = req.query;

  let query = db
    .select({
      meter: metersTable,
      user: { name: usersTable.name, id: usersTable.id },
    })
    .from(metersTable)
    .leftJoin(usersTable, eq(metersTable.userId, usersTable.id));

  const conditions = [];

  // Non-admins only see their own meters
  if (currentUser.role !== "admin") {
    conditions.push(eq(metersTable.userId, currentUser.id));
  } else if (userId) {
    conditions.push(eq(metersTable.userId, parseInt(userId as string)));
  }

  if (status) {
    conditions.push(eq(metersTable.status, status as string));
  }

  const meters = conditions.length > 0
    ? await query.where(and(...conditions)).orderBy(desc(metersTable.createdAt))
    : await query.orderBy(desc(metersTable.createdAt));

  res.json(meters.map(({ meter, user }) => formatMeter(meter, user)));
});

// POST /meters (admin only)
router.post("/meters", requireAdmin, async (req, res) => {
  const parsed = CreateMeterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", message: parsed.error.message });
    return;
  }

  const { meterNumber, location, thresholdAlert } = parsed.data;

  const existing = await db.select({ id: metersTable.id }).from(metersTable)
    .where(eq(metersTable.meterNumber, meterNumber)).limit(1);
  if (existing.length > 0) {
    res.status(400).json({ error: "Conflict", message: "Meter number already exists" });
    return;
  }

  const [meter] = await db.insert(metersTable).values({
    meterNumber,
    location,
    status: "inactive",
    balance: "0",
    totalConsumption: "0",
    thresholdAlert: thresholdAlert?.toString() ?? null,
  }).returning();

  res.status(201).json(formatMeter(meter));
});

// GET /meters/lookup/:meterNumber
router.get("/meters/lookup/:meterNumber", async (req, res) => {
  const { meterNumber } = req.params;

  const [result] = await db
    .select({ meter: metersTable, user: { name: usersTable.name, id: usersTable.id } })
    .from(metersTable)
    .leftJoin(usersTable, eq(metersTable.userId, usersTable.id))
    .where(eq(metersTable.meterNumber, meterNumber))
    .limit(1);

  if (!result) {
    res.status(404).json({ error: "Not Found", message: "Meter not found" });
    return;
  }

  res.json(formatMeter(result.meter, result.user));
});

// GET /meters/:meterId
router.get("/meters/:meterId", requireAuth, async (req, res) => {
  const meterId = parseInt(req.params.meterId);
  const currentUser = (req as any).user;

  const [result] = await db
    .select({ meter: metersTable, user: { name: usersTable.name, id: usersTable.id } })
    .from(metersTable)
    .leftJoin(usersTable, eq(metersTable.userId, usersTable.id))
    .where(eq(metersTable.id, meterId))
    .limit(1);

  if (!result) {
    res.status(404).json({ error: "Not Found", message: "Meter not found" });
    return;
  }

  if (currentUser.role !== "admin" && result.meter.userId !== currentUser.id) {
    res.status(403).json({ error: "Forbidden", message: "Access denied" });
    return;
  }

  res.json(formatMeter(result.meter, result.user));
});

// PATCH /meters/:meterId (admin only)
router.patch("/meters/:meterId", requireAdmin, async (req, res) => {
  const meterId = parseInt(req.params.meterId);
  const parsed = UpdateMeterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", message: parsed.error.message });
    return;
  }

  const updates: any = {};
  if (parsed.data.location !== undefined) updates.location = parsed.data.location;
  if (parsed.data.status !== undefined) updates.status = parsed.data.status;
  if (parsed.data.thresholdAlert !== undefined) updates.thresholdAlert = parsed.data.thresholdAlert?.toString() ?? null;

  const [meter] = await db.update(metersTable).set(updates).where(eq(metersTable.id, meterId)).returning();
  if (!meter) {
    res.status(404).json({ error: "Not Found", message: "Meter not found" });
    return;
  }

  res.json(formatMeter(meter));
});

// POST /meters/:meterId/assign (admin only)
router.post("/meters/:meterId/assign", requireAdmin, async (req, res) => {
  const meterId = parseInt(req.params.meterId);
  const parsed = AssignMeterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", message: parsed.error.message });
    return;
  }

  const { userId } = parsed.data;

  const updates: any = { userId: userId ?? null };
  if (userId !== null) {
    updates.status = "active";
  }

  const [meter] = await db.update(metersTable).set(updates).where(eq(metersTable.id, meterId)).returning();
  if (!meter) {
    res.status(404).json({ error: "Not Found", message: "Meter not found" });
    return;
  }

  let userName = null;
  if (meter.userId) {
    const [user] = await db.select({ name: usersTable.name }).from(usersTable)
      .where(eq(usersTable.id, meter.userId)).limit(1);
    userName = user?.name ?? null;
  }

  res.json(formatMeter(meter, { name: userName }));
});

// POST /meters/:meterId/clear-error (admin only) — calls Stronpower clearTamper
router.post("/meters/:meterId/clear-error", requireAdmin, async (req, res) => {
  const meterId = parseInt(req.params.meterId);

  const [existing] = await db.select().from(metersTable)
    .where(eq(metersTable.id, meterId)).limit(1);
  if (!existing) {
    res.status(404).json({ error: "Not Found", message: "Meter not found" });
    return;
  }

  // Call real Stronpower API to clear tamper state on the physical meter
  let stronResult: any = null;
  let stronError: string | null = null;
  try {
    stronResult = await clearTamperDirectly({ meterId: existing.meterNumber });
  } catch (err: any) {
    stronError = err?.message ?? "Stronpower clear-tamper failed";
    req.log?.warn({ err: stronError, meterNumber: existing.meterNumber }, "Stronpower clearTamperDirectly failed");
  }

  const [meter] = await db.update(metersTable)
    .set({ errorCode: null, errorMessage: null, status: "active" })
    .where(eq(metersTable.id, meterId))
    .returning();

  res.json({ ...formatMeter(meter), stronResult, stronError });
});

// POST /meters/:meterId/remote-switch (admin only)
router.post("/meters/:meterId/remote-switch", requireAdmin, async (req, res) => {
  const meterId = parseInt(req.params.meterId);
  const { switchState } = req.body as { switchState: "on" | "off" };
  if (switchState !== "on" && switchState !== "off") {
    res.status(400).json({ error: "Invalid request", message: "switchState must be 'on' or 'off'" });
    return;
  }

  const [existing] = await db.select().from(metersTable)
    .where(eq(metersTable.id, meterId)).limit(1);
  if (!existing) {
    res.status(404).json({ error: "Not Found", message: "Meter not found" });
    return;
  }

  try {
    const result = await remoteSwitch({ meterId: existing.meterNumber, switchState });
    if (switchState === "off") {
      await db.update(metersTable).set({ status: "disconnected" }).where(eq(metersTable.id, meterId));
    } else {
      await db.update(metersTable).set({ status: "active" }).where(eq(metersTable.id, meterId));
    }
    res.json({ success: true, switchState, result });
  } catch (err: any) {
    res.status(502).json({ error: "Stronpower API error", message: err?.message });
  }
});

// GET /meters/:meterId/stronpower-info (admin only) — live AMI status
router.get("/meters/:meterId/stronpower-info", requireAdmin, async (req, res) => {
  const meterId = parseInt(req.params.meterId);

  const [existing] = await db.select().from(metersTable)
    .where(eq(metersTable.id, meterId)).limit(1);
  if (!existing) {
    res.status(404).json({ error: "Not Found", message: "Meter not found" });
    return;
  }

  const result: any = { meterNumber: existing.meterNumber };
  try {
    result.info = await queryMeterInfo(existing.meterNumber);
  } catch (err: any) {
    result.infoError = err?.message;
  }
  try {
    result.credit = await queryMeterCredit(existing.meterNumber);
  } catch (err: any) {
    result.creditError = err?.message;
  }

  res.json(result);
});

// GET /meters/:meterId/readings
router.get("/meters/:meterId/readings", requireAuth, async (req, res) => {
  const meterId = parseInt(req.params.meterId);
  const { period = "day", limit = "100" } = req.query;
  const currentUser = (req as any).user;

  // Check access
  if (currentUser.role !== "admin") {
    const [meter] = await db.select({ userId: metersTable.userId }).from(metersTable)
      .where(eq(metersTable.id, meterId)).limit(1);
    if (!meter || meter.userId !== currentUser.id) {
      res.status(403).json({ error: "Forbidden", message: "Access denied" });
      return;
    }
  }

  const limitNum = Math.min(parseInt(limit as string), 500);
  let cutoff = new Date();
  if (period === "hour") cutoff.setHours(cutoff.getHours() - 1);
  else if (period === "day") cutoff.setDate(cutoff.getDate() - 1);
  else if (period === "week") cutoff.setDate(cutoff.getDate() - 7);
  else if (period === "month") cutoff.setMonth(cutoff.getMonth() - 1);

  const readings = await db.select().from(readingsTable)
    .where(and(eq(readingsTable.meterId, meterId), gte(readingsTable.recordedAt, cutoff)))
    .orderBy(readingsTable.recordedAt)
    .limit(limitNum);

  res.json(readings.map(r => ({
    id: r.id,
    meterId: r.meterId,
    reading: parseFloat(r.reading),
    consumption: parseFloat(r.consumption),
    recordedAt: r.recordedAt,
  })));
});

// POST /meters/:meterId/readings
router.post("/meters/:meterId/readings", requireAdmin, async (req, res) => {
  const meterId = parseInt(req.params.meterId);
  const { reading, consumption } = req.body;

  const [r] = await db.insert(readingsTable).values({
    meterId,
    reading: reading.toString(),
    consumption: consumption.toString(),
  }).returning();

  // Update meter's last reading and total consumption
  await db.update(metersTable).set({
    lastReading: reading.toString(),
    lastReadingAt: new Date(),
    totalConsumption: sql`${metersTable.totalConsumption} + ${consumption}`,
    balance: sql`GREATEST(0, ${metersTable.balance} - ${consumption})`,
  }).where(eq(metersTable.id, meterId));

  res.status(201).json({
    id: r.id,
    meterId: r.meterId,
    reading: parseFloat(r.reading),
    consumption: parseFloat(r.consumption),
    recordedAt: r.recordedAt,
  });
});

// GET /meters/:meterId/stats
router.get("/meters/:meterId/stats", requireAuth, async (req, res) => {
  const meterId = parseInt(req.params.meterId);
  const currentUser = (req as any).user;

  if (currentUser.role !== "admin") {
    const [meter] = await db.select({ userId: metersTable.userId }).from(metersTable)
      .where(eq(metersTable.id, meterId)).limit(1);
    if (!meter || meter.userId !== currentUser.id) {
      res.status(403).json({ error: "Forbidden", message: "Access denied" });
      return;
    }
  }

  const now = new Date();
  const todayStart = new Date(now); todayStart.setHours(0,0,0,0);
  const weekStart = new Date(now); weekStart.setDate(now.getDate() - 7);
  const monthStart = new Date(now); monthStart.setDate(now.getDate() - 30);

  const [meter] = await db.select().from(metersTable).where(eq(metersTable.id, meterId)).limit(1);

  const [todayResult] = await db.select({ total: sql<string>`COALESCE(SUM(consumption), 0)` })
    .from(readingsTable)
    .where(and(eq(readingsTable.meterId, meterId), gte(readingsTable.recordedAt, todayStart)));

  const [weekResult] = await db.select({ total: sql<string>`COALESCE(SUM(consumption), 0)` })
    .from(readingsTable)
    .where(and(eq(readingsTable.meterId, meterId), gte(readingsTable.recordedAt, weekStart)));

  const [monthResult] = await db.select({ total: sql<string>`COALESCE(SUM(consumption), 0)` })
    .from(readingsTable)
    .where(and(eq(readingsTable.meterId, meterId), gte(readingsTable.recordedAt, monthStart)));

  const [rechargeResult] = await db.select({
    count: sql<string>`COUNT(*)`,
    lastAmount: sql<string>`(SELECT amount FROM recharges WHERE meter_id = ${meterId} ORDER BY created_at DESC LIMIT 1)`,
    lastAt: sql<string>`(SELECT created_at FROM recharges WHERE meter_id = ${meterId} ORDER BY created_at DESC LIMIT 1)`,
  }).from(rechargesTable).where(eq(rechargesTable.meterId, meterId));

  const monthDays = 30;
  const weekConsumption = parseFloat(weekResult?.total ?? "0");

  res.json({
    meterId,
    todayConsumption: parseFloat(todayResult?.total ?? "0"),
    weekConsumption,
    monthConsumption: parseFloat(monthResult?.total ?? "0"),
    averageDailyConsumption: weekConsumption / 7,
    balance: parseFloat(meter?.balance ?? "0"),
    totalRecharges: parseInt(rechargeResult?.count ?? "0"),
    lastRechargeAmount: rechargeResult?.lastAmount ? parseFloat(rechargeResult.lastAmount) : null,
    lastRechargeAt: rechargeResult?.lastAt ?? null,
  });
});

export default router;
