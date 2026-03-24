import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { metersTable, usersTable, rechargesTable, readingsTable } from "@workspace/db/schema";
import { eq, sql, gte, desc } from "drizzle-orm";
import { requireAdmin } from "../middleware/auth.js";

const router: IRouter = Router();

// GET /admin/stats
router.get("/admin/stats", requireAdmin, async (req, res) => {
  const now = new Date();
  const todayStart = new Date(now); todayStart.setHours(0,0,0,0);
  const monthStart = new Date(now); monthStart.setDate(1); monthStart.setHours(0,0,0,0);

  const [totalMeters] = await db.select({ count: sql<string>`COUNT(*)` }).from(metersTable);
  const [activeMeters] = await db.select({ count: sql<string>`COUNT(*)` }).from(metersTable).where(eq(metersTable.status, "active"));
  const [inactiveMeters] = await db.select({ count: sql<string>`COUNT(*)` }).from(metersTable).where(eq(metersTable.status, "inactive"));
  const [errorMeters] = await db.select({ count: sql<string>`COUNT(*)` }).from(metersTable).where(eq(metersTable.status, "error"));
  const [disconnectedMeters] = await db.select({ count: sql<string>`COUNT(*)` }).from(metersTable).where(eq(metersTable.status, "disconnected"));
  const [totalUsers] = await db.select({ count: sql<string>`COUNT(*)` }).from(usersTable);
  const [totalRecharges] = await db.select({ count: sql<string>`COUNT(*)` }).from(rechargesTable);

  const [revenueToday] = await db.select({ total: sql<string>`COALESCE(SUM(amount), 0)` })
    .from(rechargesTable)
    .where(gte(rechargesTable.createdAt, todayStart));

  const [revenueMonth] = await db.select({ total: sql<string>`COALESCE(SUM(amount), 0)` })
    .from(rechargesTable)
    .where(gte(rechargesTable.createdAt, monthStart));

  const [consumptionToday] = await db.select({ total: sql<string>`COALESCE(SUM(consumption), 0)` })
    .from(readingsTable)
    .where(gte(readingsTable.recordedAt, todayStart));

  const recentRecharges = await db
    .select({ recharge: rechargesTable, meterNumber: metersTable.meterNumber })
    .from(rechargesTable)
    .leftJoin(metersTable, eq(rechargesTable.meterId, metersTable.id))
    .orderBy(desc(rechargesTable.createdAt))
    .limit(10);

  res.json({
    totalMeters: parseInt(totalMeters?.count ?? "0"),
    activeMeters: parseInt(activeMeters?.count ?? "0"),
    inactiveMeters: parseInt(inactiveMeters?.count ?? "0"),
    errorMeters: parseInt(errorMeters?.count ?? "0"),
    disconnectedMeters: parseInt(disconnectedMeters?.count ?? "0"),
    totalUsers: parseInt(totalUsers?.count ?? "0"),
    totalRecharges: parseInt(totalRecharges?.count ?? "0"),
    totalRevenueToday: parseFloat(revenueToday?.total ?? "0"),
    totalRevenueMonth: parseFloat(revenueMonth?.total ?? "0"),
    totalConsumptionToday: parseFloat(consumptionToday?.total ?? "0"),
    recentRecharges: recentRecharges.map(({ recharge, meterNumber }) => ({
      id: recharge.id,
      meterId: recharge.meterId,
      meterNumber: meterNumber ?? "",
      userId: recharge.userId ?? null,
      amount: parseFloat(recharge.amount),
      units: parseFloat(recharge.units),
      token: recharge.token,
      paymentMethod: recharge.paymentMethod,
      paymentStatus: recharge.paymentStatus,
      phoneNumber: recharge.phoneNumber ?? null,
      createdAt: recharge.createdAt,
    })),
    meterStatusBreakdown: [
      { status: "active", count: parseInt(activeMeters?.count ?? "0") },
      { status: "inactive", count: parseInt(inactiveMeters?.count ?? "0") },
      { status: "error", count: parseInt(errorMeters?.count ?? "0") },
      { status: "disconnected", count: parseInt(disconnectedMeters?.count ?? "0") },
    ],
  });
});

export default router;
