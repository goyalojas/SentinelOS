import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { zonesTable } from "./zones";

export const permitsTable = pgTable("permits", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  type: text("type").notNull(),
  status: text("status").notNull().default("PENDING"),
  zoneId: integer("zone_id").notNull().references(() => zonesTable.id),
  issuedBy: text("issued_by").notNull(),
  workDescription: text("work_description").notNull(),
  validFrom: timestamp("valid_from", { withTimezone: true }).notNull(),
  validTo: timestamp("valid_to", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const permitWorkersTable = pgTable("permit_workers", {
  id: serial("id").primaryKey(),
  permitId: integer("permit_id").notNull().references(() => permitsTable.id),
  workerId: integer("worker_id").notNull(),
});

export const insertPermitSchema = createInsertSchema(permitsTable).omit({ id: true, createdAt: true });
export type InsertPermit = z.infer<typeof insertPermitSchema>;
export type Permit = typeof permitsTable.$inferSelect;
