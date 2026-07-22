import { pgTable, text, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { zonesTable } from "./zones";

export const incidentsTable = pgTable("incidents", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  status: text("status").notNull().default("DETECTING"),
  riskScore: real("risk_score").notNull().default(0),
  riskLevel: text("risk_level").notNull().default("LOW"),
  zoneId: integer("zone_id").notNull().references(() => zonesTable.id),
  detectedAt: timestamp("detected_at", { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const timelineEventsTable = pgTable("timeline_events", {
  id: serial("id").primaryKey(),
  incidentId: integer("incident_id").notNull().references(() => incidentsTable.id),
  time: timestamp("time", { withTimezone: true }).notNull(),
  eventType: text("event_type").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  sourceType: text("source_type").notNull().default("SYSTEM"),
  sourceId: integer("source_id"),
  riskDelta: real("risk_delta").notNull().default(0),
  cumulativeRisk: real("cumulative_risk").notNull().default(0),
  severity: text("severity").notNull().default("INFO"),
  metadataJson: text("metadata_json"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const actionRecommendationsTable = pgTable("action_recommendations", {
  id: serial("id").primaryKey(),
  incidentId: integer("incident_id").notNull().references(() => incidentsTable.id),
  priority: integer("priority").notNull().default(1),
  action: text("action").notNull(),
  rationale: text("rationale").notNull(),
  estimatedImpact: text("estimated_impact").notNull(),
  urgency: text("urgency").notNull().default("MEDIUM"),
  status: text("status").notNull().default("PENDING"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const agentReportsTable = pgTable("agent_reports", {
  id: serial("id").primaryKey(),
  incidentId: integer("incident_id").notNull().references(() => incidentsTable.id),
  agentType: text("agent_type").notNull(),
  agentName: text("agent_name").notNull(),
  status: text("status").notNull().default("RUNNING"),
  findings: text("findings").notNull().default(""),
  confidence: real("confidence").notNull().default(0),
  citations: text("citations").array().notNull().default([]),
  timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertIncidentSchema = createInsertSchema(incidentsTable).omit({ id: true, createdAt: true });
export type InsertIncident = z.infer<typeof insertIncidentSchema>;
export type Incident = typeof incidentsTable.$inferSelect;

export const insertTimelineEventSchema = createInsertSchema(timelineEventsTable).omit({ id: true, createdAt: true });
export type InsertTimelineEvent = z.infer<typeof insertTimelineEventSchema>;
export type TimelineEvent = typeof timelineEventsTable.$inferSelect;

export const insertActionRecommendationSchema = createInsertSchema(actionRecommendationsTable).omit({ id: true, createdAt: true });
export type InsertActionRecommendation = z.infer<typeof insertActionRecommendationSchema>;
export type ActionRecommendation = typeof actionRecommendationsTable.$inferSelect;

export const insertAgentReportSchema = createInsertSchema(agentReportsTable).omit({ id: true, createdAt: true });
export type InsertAgentReport = z.infer<typeof insertAgentReportSchema>;
export type AgentReport = typeof agentReportsTable.$inferSelect;
