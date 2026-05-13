import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { appSettingsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middleware/auth.js";

const router: IRouter = Router();

const SENSITIVE_KEYS = new Set([
  "stron_password",
  "airtel_api_secret",
  "orange_api_secret",
  "card_api_secret",
  "pos_api_key",
]);

// GET /settings — returns all settings (admin only)
router.get("/settings", requireAuth, async (req, res) => {
  const currentUser = (req as any).user;
  if (currentUser.role !== "admin") {
    res.status(403).json({ error: "Forbidden", message: "Admin access required" });
    return;
  }

  const rows = await db.select().from(appSettingsTable);
  const result: Record<string, string | null> = {};
  for (const row of rows) {
    result[row.key] = SENSITIVE_KEYS.has(row.key) && row.value ? "••••••••" : row.value;
  }
  res.json(result);
});

// PUT /settings — upsert multiple settings (admin only)
router.put("/settings", requireAuth, async (req, res) => {
  const currentUser = (req as any).user;
  if (currentUser.role !== "admin") {
    res.status(403).json({ error: "Forbidden", message: "Admin access required" });
    return;
  }

  const updates: Record<string, string> = req.body;
  if (!updates || typeof updates !== "object") {
    res.status(400).json({ error: "Invalid body" });
    return;
  }

  const now = new Date();
  for (const [key, value] of Object.entries(updates)) {
    if (typeof value !== "string") continue;
    if (value === "••••••••") continue; // skip masked placeholder
    await db
      .insert(appSettingsTable)
      .values({ key, value, updatedAt: now })
      .onConflictDoUpdate({
        target: appSettingsTable.key,
        set: { value, updatedAt: now },
      });
  }
  res.json({ success: true });
});

// Helper: read a single setting from DB, fallback to env
export async function getAppSetting(key: string, envFallback?: string): Promise<string> {
  const [row] = await db.select().from(appSettingsTable).where(eq(appSettingsTable.key, key));
  return row?.value || envFallback || "";
}

export default router;
