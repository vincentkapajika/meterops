import { pgTable, serial, integer, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { metersTable } from "./meters";

export const readingsTable = pgTable("readings", {
  id: serial("id").primaryKey(),
  meterId: integer("meter_id").notNull().references(() => metersTable.id),
  reading: numeric("reading", { precision: 12, scale: 3 }).notNull(),
  consumption: numeric("consumption", { precision: 10, scale: 3 }).notNull().default("0"),
  recordedAt: timestamp("recorded_at").notNull().defaultNow(),
});

export const insertReadingSchema = createInsertSchema(readingsTable).omit({ id: true, recordedAt: true });
export type InsertReading = z.infer<typeof insertReadingSchema>;
export type Reading = typeof readingsTable.$inferSelect;
