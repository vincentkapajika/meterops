import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { usersTable, metersTable } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { hashPassword } from "./auth.js";
import { z } from "zod";

const router: IRouter = Router();

const UpdateProfileBody = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().nullable().optional(),
  currentPassword: z.string().min(6).optional(),
  newPassword: z.string().min(6).optional(),
});

// PATCH /users/me — update own profile (any authenticated user)
router.patch("/users/me", requireAuth, async (req, res) => {
  const currentUser = (req as any).user;
  const parsed = UpdateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", message: parsed.error.message });
    return;
  }

  const { name, phone, currentPassword, newPassword } = parsed.data;

  // If changing password, verify current password first
  if (newPassword) {
    if (!currentPassword) {
      res.status(400).json({ error: "Bad Request", message: "Current password is required to set a new password" });
      return;
    }
    const [dbUser] = await db.select().from(usersTable).where(eq(usersTable.id, currentUser.id)).limit(1);
    if (!dbUser || dbUser.password !== hashPassword(currentPassword)) {
      res.status(401).json({ error: "Unauthorized", message: "Current password is incorrect" });
      return;
    }
  }

  const updates: Partial<typeof usersTable.$inferInsert> = {};
  if (name !== undefined) updates.name = name;
  if (phone !== undefined) updates.phone = phone;
  if (newPassword) updates.password = hashPassword(newPassword);

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "Bad Request", message: "No fields to update" });
    return;
  }

  const [updated] = await db.update(usersTable)
    .set(updates)
    .where(eq(usersTable.id, currentUser.id))
    .returning();

  res.json({
    id: updated.id,
    name: updated.name,
    email: updated.email,
    phone: updated.phone ?? null,
    role: updated.role,
    createdAt: updated.createdAt,
  });
});

// GET /users (admin only)
router.get("/users", requireAdmin, async (req, res) => {
  const users = await db.select().from(usersTable).orderBy(usersTable.createdAt);

  res.json(users.map(u => ({
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone ?? null,
    role: u.role,
    createdAt: u.createdAt,
  })));
});

export default router;
