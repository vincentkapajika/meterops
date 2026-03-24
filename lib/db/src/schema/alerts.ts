import { pgTable, serial, integer, numeric, varchar, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { metersTable } from "./meters";

export const alertsTable = pgTable("alerts", {
  id: serial("id").primaryKey(),
  meterId: integer("meter_id").notNull().references(() => metersTable.id),
  type: varchar("type", { length: 30 }).notNull(),
  threshold: numeric("threshold", { precision: 10, scale: 3 }),
  message: text("message").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  triggeredAt: timestamp("triggered_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertAlertSchema = createInsertSchema(alertsTable).omit({ id: true, createdAt: true });
export type InsertAlert = z.infer<typeof insertAlertSchema>;
export type Alert = typeof alertsTable.$inferSelect;
