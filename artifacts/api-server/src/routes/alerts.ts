import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { alertsTable, metersTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middleware/auth.js";
import { CreateAlertBody } from "@workspace/api-zod";

const router: IRouter = Router();

function formatAlert(alert: any, meterNumber?: string) {
  return {
    id: alert.id,
    meterId: alert.meterId,
    meterNumber: meterNumber ?? "",
    type: alert.type,
    threshold: alert.threshold ? parseFloat(alert.threshold) : null,
    message: alert.message,
    isActive: alert.isActive,
    triggeredAt: alert.triggeredAt ?? null,
    createdAt: alert.createdAt,
  };
}

// GET /alerts
router.get("/alerts", requireAuth, async (req, res) => {
  const currentUser = (req as any).user;

  // Get meters this user has access to
  let meterIds: number[] = [];
  if (currentUser.role === "admin") {
    const meters = await db.select({ id: metersTable.id }).from(metersTable);
    meterIds = meters.map(m => m.id);
  } else {
    const meters = await db.select({ id: metersTable.id }).from(metersTable)
      .where(eq(metersTable.userId, currentUser.id));
    meterIds = meters.map(m => m.id);
  }

  if (meterIds.length === 0) {
    res.json([]);
    return;
  }

  const results = await db
    .select({ alert: alertsTable, meterNumber: metersTable.meterNumber })
    .from(alertsTable)
    .leftJoin(metersTable, eq(alertsTable.meterId, metersTable.id));

  res.json(results.map(({ alert, meterNumber }) => formatAlert(alert, meterNumber ?? undefined)));
});

// POST /alerts
router.post("/alerts", requireAuth, async (req, res) => {
  const parsed = CreateAlertBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", message: parsed.error.message });
    return;
  }

  const { meterId, type, threshold, message } = parsed.data;

  const [alert] = await db.insert(alertsTable).values({
    meterId,
    type,
    threshold: threshold?.toString() ?? null,
    message,
    isActive: true,
  }).returning();

  const [meter] = await db.select({ meterNumber: metersTable.meterNumber }).from(metersTable)
    .where(eq(metersTable.id, meterId)).limit(1);

  res.status(201).json(formatAlert(alert, meter?.meterNumber));
});

// DELETE /alerts/:alertId
router.delete("/alerts/:alertId", requireAuth, async (req, res) => {
  const alertId = parseInt(req.params.alertId);

  await db.delete(alertsTable).where(eq(alertsTable.id, alertId));
  res.json({ success: true, message: "Alert deleted" });
});

export default router;
