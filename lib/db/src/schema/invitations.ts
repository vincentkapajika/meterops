import { pgTable, serial, integer, varchar, timestamp, jsonb } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const invitationsTable = pgTable("invitations", {
  id: serial("id").primaryKey(),
  email: varchar("email", { length: 255 }).notNull(),
  role: varchar("role", { length: 20 }).notNull().default("vendor"),
  privileges: jsonb("privileges").notNull().$type<Record<string, boolean>>().default({}),
  token: varchar("token", { length: 64 }).notNull().unique(),
  invitedBy: integer("invited_by").notNull().references(() => usersTable.id),
  acceptedAt: timestamp("accepted_at"),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Invitation = typeof invitationsTable.$inferSelect;
