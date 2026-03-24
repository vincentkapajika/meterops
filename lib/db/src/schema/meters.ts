import { pgTable, serial, text, varchar, timestamp, numeric, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const metersTable = pgTable("meters", {
  id: serial("id").primaryKey(),
  meterNumber: varchar("meter_number", { length: 50 }).notNull().unique(),
  location: text("location").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("inactive"),
  errorCode: varchar("error_code", { length: 50 }),
  errorMessage: text("error_message"),
  balance: numeric("balance", { precision: 10, scale: 3 }).notNull().default("0"),
  totalConsumption: numeric("total_consumption", { precision: 12, scale: 3 }).notNull().default("0"),
  lastReading: numeric("last_reading", { precision: 12, scale: 3 }),
  lastReadingAt: timestamp("last_reading_at"),
  thresholdAlert: numeric("threshold_alert", { precision: 10, scale: 3 }),
  userId: integer("user_id").references(() => usersTable.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertMeterSchema = createInsertSchema(metersTable).omit({ id: true, createdAt: true });
export type InsertMeter = z.infer<typeof insertMeterSchema>;
export type Meter = typeof metersTable.$inferSelect;
