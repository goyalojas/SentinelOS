import { Router, type IRouter } from "express";
import { db, incidentsTable, timelineEventsTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";

const router: IRouter = Router();

router.post("/simulation/counterfactual", async (req, res): Promise<void> => {
  const { incidentId, variable, value, description } = req.body;
  if (!incidentId || !variable || value == null) {
    res.status(400).json({ error: "Missing required fields" }); return;
  }

  const [incident] = await db.select().from(incidentsTable).where(eq(incidentsTable.id, incidentId));
  if (!incident) { res.status(404).json({ error: "Incident not found" }); return; }

  const originalTimeline = await db
    .select()
    .from(timelineEventsTable)
    .where(eq(timelineEventsTable.incidentId, incidentId))
    .orderBy(asc(timelineEventsTable.time));

  const originalRisk = incident.riskScore;

  // Compute simulated risk based on counterfactual variable
  let riskModifier = 1.0;
  let outcome = "UNCHANGED";
  let narrative = "";

  switch (variable) {
    case "VENTILATION_START_MINUTES_EARLIER":
      riskModifier = Math.max(0.05, 1 - (value * 0.08));
      outcome = riskModifier < 0.3 ? "PREVENTED" : riskModifier < 0.7 ? "MITIGATED" : "UNCHANGED";
      narrative = `If ventilation had started ${value} minutes earlier, gas concentration would have been reduced by approximately ${Math.round(value * 8)}%. The exhaust fan would have maintained safe levels before the maintenance window opened. Explosion probability drops from ${originalRisk.toFixed(0)}% to ${(originalRisk * riskModifier).toFixed(0)}%.`;
      break;
    case "PERMIT_DELAYED_MINUTES":
      riskModifier = Math.max(0.02, 1 - (value * 0.06));
      outcome = riskModifier < 0.2 ? "PREVENTED" : "MITIGATED";
      narrative = `Delaying permit WP-2024-047 by ${value} minutes would have allowed gas sensors to return to normal range before maintenance commenced. Workers would not have been exposed during the high-risk window. Risk drops to ${(originalRisk * riskModifier).toFixed(0)}%.`;
      break;
    case "ADDITIONAL_WORKERS":
      riskModifier = Math.min(2.0, 1 + (value * 0.15));
      outcome = riskModifier > 1.5 ? "CATASTROPHIC" : "WORSENED";
      narrative = `Adding ${value} more worker(s) to Zone B during this event would have increased human exposure risk by ${Math.round(value * 15)}%. Emergency evacuation complexity increases. Risk escalates to ${Math.min(100, originalRisk * riskModifier).toFixed(0)}%.`;
      break;
    case "GAS_LEVEL_INCREASE_PERCENT":
      riskModifier = 1 + (value * 0.012);
      outcome = riskModifier > 1.4 ? "CATASTROPHIC" : "WORSENED";
      narrative = `A ${value}% increase in gas concentration would have triggered explosive range thresholds ${Math.round(value * 0.3)} minutes earlier. Multiple sensors would have reached CRITICAL simultaneously. Probability climbs to ${Math.min(100, originalRisk * riskModifier).toFixed(0)}%.`;
      break;
    case "MAINTENANCE_DELAY_HOURS":
      riskModifier = Math.max(0.1, 1 - (value * 0.2));
      outcome = riskModifier < 0.3 ? "PREVENTED" : "MITIGATED";
      narrative = `Delaying maintenance by ${value} hour(s) would have allowed the morning shift gas purge cycle to complete, reducing baseline concentration by 40%. The permit window would have opened into a safe environment. Risk drops to ${(originalRisk * riskModifier).toFixed(0)}%.`;
      break;
    default:
      riskModifier = 1.0;
      narrative = "No significant change detected for this variable.";
  }

  const simulatedRisk = Math.min(100, Math.max(1, originalRisk * riskModifier));

  // Modify timeline slightly for simulation
  const revisedTimeline = originalTimeline.map((t, i) => ({
    id: t.id,
    incidentId: t.incidentId,
    time: t.time.toISOString(),
    eventType: t.eventType,
    title: t.title,
    description: t.description,
    sourceType: t.sourceType,
    sourceId: t.sourceId ?? null,
    riskDelta: t.riskDelta * riskModifier,
    cumulativeRisk: Math.min(100, t.cumulativeRisk * riskModifier),
    severity: simulatedRisk < 30 ? "INFO" : simulatedRisk < 60 ? "WARNING" : t.severity,
    metadataJson: t.metadataJson ?? undefined,
  }));

  res.json({
    incidentId,
    variable,
    value,
    originalRisk,
    simulatedRisk: Math.round(simulatedRisk * 10) / 10,
    riskChange: Math.round((simulatedRisk - originalRisk) * 10) / 10,
    outcome,
    revisedTimeline,
    narrative,
  });
});

export default router;
