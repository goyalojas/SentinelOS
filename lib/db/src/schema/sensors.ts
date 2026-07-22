import { pgTable, text, serial, real, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { zonesTable } from "./zones";

export const sensorsTable = pgTable("sensors", {
  id: serial("id").primaryKey(),
  zoneId: integer("zone_id").notNull().references(() => zonesTable.id),
  name: text("name").notNull(),
  type: text("type").notNull(),
  unit: text("unit").notNull(),
  currentValue: real("current_value").notNull().default(0),
  threshold: real("threshold").notNull().default(100),
  status: text("status").notNull().default("ONLINE"),
  alerting: boolean("alerting").notNull().default(false),
  x: real("x").notNull().default(0),
  y: real("y").notNull().default(0),
  lastUpdated: timestamp("last_updated", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sensorReadingsTable = pgTable("sensor_readings", {
  id: serial("id").primaryKey(),
  sensorId: integer("sensor_id").notNull().references(() => sensorsTable.id),
  value: real("value").notNull(),
  timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSensorSchema = createInsertSchema(sensorsTable).omit({ id: true, createdAt: true });
export type InsertSensor = z.infer<typeof insertSensorSchema>;
export type Sensor = typeof sensorsTable.$inferSelect;

export const insertSensorReadingSchema = createInsertSchema(sensorReadingsTable).omit({ id: true });
export type InsertSensorReading = z.infer<typeof insertSensorReadingSchema>;
export type SensorReading = typeof sensorReadingsTable.$inferSelect;
