import { Router, type IRouter } from "express";
import {
  db,
  incidentsTable,
  timelineEventsTable,
  actionRecommendationsTable,
  agentReportsTable,
  zonesTable,
} from "@workspace/db";
import { eq, asc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/incidents", async (req, res): Promise<void> => {
  const { status } = req.query;
  const incidents = await db.select().from(incidentsTable).orderBy(asc(incidentsTable.detectedAt));
  const zones = await db.select().from(zonesTable);
  const zoneMap = new Map(zones.map(z => [z.id, z.name]));
  const events = await db.select().from(timelineEventsTable);

  let filtered = incidents;
  if (status) filtered = filtered.filter(i => i.status === String(status));

  res.json(filtered.map(i => ({
    id: i.id,
    title: i.title,
    description: i.description,
    status: i.status,
    riskScore: i.riskScore,
    riskLevel: i.riskLevel,
    zoneId: i.zoneId,
    zoneName: zoneMap.get(i.zoneId) ?? "Unknown",
    detectedAt: i.detectedAt.toISOString(),
    resolvedAt: i.resolvedAt?.toISOString() ?? null,
    eventCount: events.filter(e => e.incidentId === i.id).length,
  })));
});

router.get("/incidents/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [incident] = await db.select().from(incidentsTable).where(eq(incidentsTable.id, id));
  if (!incident) { res.status(404).json({ error: "Incident not found" }); return; }

  const [zone] = await db.select().from(zonesTable).where(eq(zonesTable.id, incident.zoneId));
  const timeline = await db
    .select()
    .from(timelineEventsTable)
    .where(eq(timelineEventsTable.incidentId, id))
    .orderBy(asc(timelineEventsTable.time));
  const recommendations = await db
    .select()
    .from(actionRecommendationsTable)
    .where(eq(actionRecommendationsTable.incidentId, id))
    .orderBy(asc(actionRecommendationsTable.priority));
  const agentReports = await db
    .select()
    .from(agentReportsTable)
    .where(eq(agentReportsTable.incidentId, id));

  const formatTimeline = (t: typeof timelineEventsTable.$inferSelect) => ({
    id: t.id,
    incidentId: t.incidentId,
    time: t.time.toISOString(),
    eventType: t.eventType,
    title: t.title,
    description: t.description,
    sourceType: t.sourceType,
    sourceId: t.sourceId ?? null,
    riskDelta: t.riskDelta,
    cumulativeRisk: t.cumulativeRisk,
    severity: t.severity,
    metadataJson: t.metadataJson ?? undefined,
  });

  res.json({
    id: incident.id,
    title: incident.title,
    description: incident.description,
    status: incident.status,
    riskScore: incident.riskScore,
    riskLevel: incident.riskLevel,
    zoneId: incident.zoneId,
    zoneName: zone?.name ?? "Unknown",
    detectedAt: incident.detectedAt.toISOString(),
    resolvedAt: incident.resolvedAt?.toISOString() ?? null,
    eventCount: timeline.length,
    timeline: timeline.map(formatTimeline),
    recommendations: recommendations.map(r => ({
      id: r.id,
      incidentId: r.incidentId,
      priority: r.priority,
      action: r.action,
      rationale: r.rationale,
      estimatedImpact: r.estimatedImpact,
      urgency: r.urgency,
      status: r.status,
    })),
    agentReports: agentReports.map(a => ({
      id: a.id,
      incidentId: a.incidentId,
      agentType: a.agentType,
      agentName: a.agentName,
      status: a.status,
      findings: a.findings,
      confidence: a.confidence,
      timestamp: a.timestamp.toISOString(),
      citations: a.citations ?? [],
    })),
  });
});

router.get("/incidents/:id/timeline", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const timeline = await db
    .select()
    .from(timelineEventsTable)
    .where(eq(timelineEventsTable.incidentId, id))
    .orderBy(asc(timelineEventsTable.time));

  res.json(timeline.map(t => ({
    id: t.id,
    incidentId: t.incidentId,
    time: t.time.toISOString(),
    eventType: t.eventType,
    title: t.title,
    description: t.description,
    sourceType: t.sourceType,
    sourceId: t.sourceId ?? null,
    riskDelta: t.riskDelta,
    cumulativeRisk: t.cumulativeRisk,
    severity: t.severity,
    metadataJson: t.metadataJson ?? undefined,
  })));
});

router.get("/incidents/:id/recommendations", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const recs = await db
    .select()
    .from(actionRecommendationsTable)
    .where(eq(actionRecommendationsTable.incidentId, id))
    .orderBy(asc(actionRecommendationsTable.priority));

  res.json(recs.map(r => ({
    id: r.id,
    incidentId: r.incidentId,
    priority: r.priority,
    action: r.action,
    rationale: r.rationale,
    estimatedImpact: r.estimatedImpact,
    urgency: r.urgency,
    status: r.status,
  })));
});

router.get("/incidents/:id/agent-reports", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const reports = await db
    .select()
    .from(agentReportsTable)
    .where(eq(agentReportsTable.incidentId, id));

  res.json(reports.map(a => ({
    id: a.id,
    incidentId: a.incidentId,
    agentType: a.agentType,
    agentName: a.agentName,
    status: a.status,
    findings: a.findings,
    confidence: a.confidence,
    timestamp: a.timestamp.toISOString(),
    citations: a.citations ?? [],
  })));
});

router.get("/incidents/:id/audit-report", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [incident] = await db.select().from(incidentsTable).where(eq(incidentsTable.id, id));
  if (!incident) { res.status(404).json({ error: "Incident not found" }); return; }

  const timeline = await db
    .select()
    .from(timelineEventsTable)
    .where(eq(timelineEventsTable.incidentId, id))
    .orderBy(asc(timelineEventsTable.time));

  res.json({
    incidentId: id,
    generatedAt: new Date().toISOString(),
    summary: `Compound risk incident detected in Zone B at ${incident.detectedAt.toISOString()}. Peak risk score reached ${incident.riskScore}%. Multi-agent investigation identified ${timeline.length} causal events.`,
    complianceChecks: [
      { standard: "OISD-116", requirement: "Gas detection system response within 30 seconds", status: "FAIL", details: "Gas detected at 09:24, alert not escalated until 09:28 (4 min delay)" },
      { standard: "DGMS", requirement: "Permit-to-work system verification before entry", status: "PASS", details: "Permit WP-2024-047 was active prior to worker entry" },
      { standard: "Factory Act 1948", requirement: "Exhaust ventilation operational during hot work", status: "FAIL", details: "Exhaust Fan EF-02 went offline at 09:26, work permit not suspended" },
      { standard: "OISD-116", requirement: "Emergency evacuation initiated within 5 minutes of CRITICAL alert", status: "WARNING", details: "Evacuation recommended at 09:31 — manual verification required" },
    ],
    causalChain: timeline.map(t => t.title),
    recommendations: [
      "Install automated permit suspension triggers on gas sensor threshold breach",
      "Mandatory ventilation status check before permit activation in Zone B",
      "Reduce gas sensor alert escalation time from 4 minutes to 30 seconds",
      "Implement worker location integration with evacuation system",
    ],
  });
});

export default router;
