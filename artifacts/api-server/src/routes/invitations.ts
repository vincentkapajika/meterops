import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { invitationsTable, usersTable } from "@workspace/db/schema";
import { eq, desc } from "drizzle-orm";
import { requireAdmin } from "../middleware/auth.js";
import { hashPassword } from "./auth.js";
import crypto from "crypto";
import { z } from "zod";

const router: IRouter = Router();

const CreateInvitationBody = z.object({
  email: z.string().email(),
  role: z.enum(["admin", "vendor"]),
  privileges: z.object({
    canViewMeters: z.boolean().default(true),
    canManageMeters: z.boolean().default(false),
    canViewRecharges: z.boolean().default(true),
    canManageRecharges: z.boolean().default(false),
    canViewUsers: z.boolean().default(false),
    canManageUsers: z.boolean().default(false),
    canViewAlerts: z.boolean().default(true),
    canManageAlerts: z.boolean().default(false),
  }).default({}),
});

const AcceptInviteBody = z.object({
  token: z.string(),
  name: z.string().min(2),
  password: z.string().min(6),
});

// GET /invitations — admin only, list all invitations with inviter info
router.get("/invitations", requireAdmin, async (req, res) => {
  const rows = await db
    .select({
      invitation: invitationsTable,
      inviterName: usersTable.name,
      inviterEmail: usersTable.email,
    })
    .from(invitationsTable)
    .leftJoin(usersTable, eq(invitationsTable.invitedBy, usersTable.id))
    .orderBy(desc(invitationsTable.createdAt));

  res.json(rows.map(({ invitation, inviterName, inviterEmail }) => ({
    id: invitation.id,
    email: invitation.email,
    role: invitation.role,
    privileges: invitation.privileges,
    token: invitation.token,
    invitedBy: { name: inviterName, email: inviterEmail },
    acceptedAt: invitation.acceptedAt,
    expiresAt: invitation.expiresAt,
    createdAt: invitation.createdAt,
    status: invitation.acceptedAt
      ? "accepted"
      : new Date(invitation.expiresAt) < new Date()
      ? "expired"
      : "pending",
  })));
});

// POST /invitations — admin only, create an invitation
router.post("/invitations", requireAdmin, async (req, res) => {
  const parsed = CreateInvitationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", message: parsed.error.message });
    return;
  }

  const { email, role, privileges } = parsed.data;
  const currentUser = (req as any).user;

  // Check if email already registered
  const [existing] = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (existing) {
    res.status(400).json({ error: "Conflict", message: "This email is already registered as a user" });
    return;
  }

  // Revoke any pending invitation for this email
  await db.delete(invitationsTable).where(eq(invitationsTable.email, email));

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const [invitation] = await db.insert(invitationsTable).values({
    email,
    role,
    privileges: privileges as Record<string, boolean>,
    token,
    invitedBy: currentUser.id,
    expiresAt,
  }).returning();

  res.status(201).json({
    id: invitation.id,
    email: invitation.email,
    role: invitation.role,
    privileges: invitation.privileges,
    token: invitation.token,
    expiresAt: invitation.expiresAt,
    createdAt: invitation.createdAt,
    status: "pending",
  });
});

// DELETE /invitations/:id — admin only, revoke
router.delete("/invitations/:id", requireAdmin, async (req, res) => {
  const id = parseInt(req.params.id);
  const [deleted] = await db.delete(invitationsTable).where(eq(invitationsTable.id, id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Not Found", message: "Invitation not found" });
    return;
  }
  res.json({ success: true });
});

// GET /auth/invite/:token — public, get invitation details for the accept page
router.get("/auth/invite/:token", async (req, res) => {
  const { token } = req.params;
  const [row] = await db
    .select({ invitation: invitationsTable, inviterName: usersTable.name })
    .from(invitationsTable)
    .leftJoin(usersTable, eq(invitationsTable.invitedBy, usersTable.id))
    .where(eq(invitationsTable.token, token))
    .limit(1);

  if (!row) {
    res.status(404).json({ error: "Not Found", message: "Invitation not found or already used" });
    return;
  }
  if (row.invitation.acceptedAt) {
    res.status(410).json({ error: "Gone", message: "This invitation has already been accepted" });
    return;
  }
  if (new Date(row.invitation.expiresAt) < new Date()) {
    res.status(410).json({ error: "Gone", message: "This invitation has expired" });
    return;
  }

  res.json({
    email: row.invitation.email,
    role: row.invitation.role,
    privileges: row.invitation.privileges,
    invitedBy: row.inviterName,
    expiresAt: row.invitation.expiresAt,
  });
});

// POST /auth/accept-invite — public, complete registration from invite
router.post("/auth/accept-invite", async (req, res) => {
  const parsed = AcceptInviteBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request", message: parsed.error.message });
    return;
  }

  const { token, name, password } = parsed.data;
  const [inv] = await db.select().from(invitationsTable).where(eq(invitationsTable.token, token)).limit(1);

  if (!inv) {
    res.status(404).json({ error: "Not Found", message: "Invitation not found" });
    return;
  }
  if (inv.acceptedAt) {
    res.status(410).json({ error: "Gone", message: "This invitation has already been accepted" });
    return;
  }
  if (new Date(inv.expiresAt) < new Date()) {
    res.status(410).json({ error: "Gone", message: "This invitation has expired" });
    return;
  }

  // Check email not already taken
  const [existing] = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.email, inv.email)).limit(1);
  if (existing) {
    res.status(400).json({ error: "Conflict", message: "Email already registered" });
    return;
  }

  // Create the user
  const [user] = await db.insert(usersTable).values({
    name,
    email: inv.email,
    password: hashPassword(password),
    role: inv.role,
  }).returning();

  // Mark invitation as accepted
  await db.update(invitationsTable).set({ acceptedAt: new Date() }).where(eq(invitationsTable.id, inv.id));

  res.status(201).json({
    message: "Account created successfully. You can now log in.",
    email: user.email,
    role: user.role,
  });
});

export default router;
