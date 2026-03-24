import { pgTable, serial, integer, numeric, varchar, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { metersTable } from "./meters";
import { usersTable } from "./users";

export const rechargesTable = pgTable("recharges", {
  id: serial("id").primaryKey(),
  meterId: integer("meter_id").notNull().references(() => metersTable.id),
  userId: integer("user_id").references(() => usersTable.id),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  units: numeric("units", { precision: 10, scale: 3 }).notNull(),
  token: varchar("token", { length: 50 }).notNull().unique(),
  paymentMethod: varchar("payment_method", { length: 30 }).notNull(),
  paymentStatus: varchar("payment_status", { length: 20 }).notNull().default("pending"),
  phoneNumber: varchar("phone_number", { length: 50 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertRechargeSchema = createInsertSchema(rechargesTable).omit({ id: true, createdAt: true });
export type InsertRecharge = z.infer<typeof insertRechargeSchema>;
export type Recharge = typeof rechargesTable.$inferSelect;
