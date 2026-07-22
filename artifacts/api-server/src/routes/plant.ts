import { Router, type IRouter } from "express";
import { db, zonesTable, sensorsTable, workersTable, permitsTable, incidentsTable } from "@workspace/db";
import { eq, count, and, isNotNull } from "drizzle-orm";

const router: IRouter = Router();

router.get("/plant/status", async (req, res): Promise<void> => {
  const zones = await db.select().from(zonesTable);
  const sensors = await db.select().from(sensorsTable);
  const workers = await db.select().from(workersTable).where(eq(workersTable.status, "ON_SITE"));
  const permits = await db.select().from(permitsTable).where(eq(permitsTable.status, "ACTIVE"));
  const incidents = await db.select().from(incidentsTable).where(eq(incidentsTable.status, "ACTIVE"));

  const alertingSensors = sensors.filter(s => s.alerting).length;

  const maxRisk = zones.reduce((max, z) => Math.max(max, z.riskScore), 0);
  let riskLevel = "LOW";
  if (maxRisk >= 80) riskLevel = "CRITICAL";
  else if (maxRisk >= 60) riskLevel = "HIGH";
  else if (maxRisk >= 30) riskLevel = "ELEVATED";

  const zoneSummaries = zones.map(z => {
    const zoneWorkers = workers.filter(w => w.zoneId === z.id);
    const zoneSensors = sensors.filter(s => s.zoneId === z.id);
    return {
      id: z.id,
      name: z.name,
      riskLevel: z.riskLevel,
      riskScore: z.riskScore,
      workerCount: zoneWorkers.length,
      sensorCount: zoneSensors.length,
      hasActiveIncident: incidents.some(i => i.zoneId === z.id),
    };
  });

  res.json({
    riskLevel,
    riskScore: maxRisk,
    activeIncidents: incidents.length,
    workersOnSite: workers.length,
    activeSensors: sensors.filter(s => s.status === "ONLINE" || s.status === "ALERTING").length,
    activePermits: permits.length,
    alertingSensors,
    zones: zoneSummaries,
    timestamp: new Date().toISOString(),
  });
});

router.get("/plant/evidence-graph", async (req, res): Promise<void> => {
  const zones = await db.select().from(zonesTable);
  const sensors = await db.select().from(sensorsTable).where(eq(sensorsTable.alerting, true));
  const workers = await db.select().from(workersTable).where(eq(workersTable.status, "ON_SITE"));
  const incidents = await db.select().from(incidentsTable).where(eq(incidentsTable.status, "ACTIVE"));

  const nodes: any[] = [];
  const edges: any[] = [];

  // Add zone nodes
  zones.forEach((z, i) => {
    nodes.push({
      id: `zone-${z.id}`,
      label: z.name,
      type: "ZONE",
      riskScore: z.riskScore,
      x: z.x + z.width / 2,
      y: z.y + z.height / 2,
    });
  });

  // Add alerting sensor nodes and edges
  sensors.forEach((s, i) => {
    nodes.push({
      id: `sensor-${s.id}`,
      label: `${s.name}`,
      type: "SENSOR",
      riskScore: Math.min(100, (s.currentValue / s.threshold) * 100),
      x: s.x,
      y: s.y,
    });
    edges.push({
      id: `e-sensor-${s.id}`,
      source: `sensor-${s.id}`,
      target: `zone-${s.zoneId}`,
      label: `${s.type} alert`,
      weight: s.currentValue / s.threshold,
      riskPropagation: Math.min(1, s.currentValue / s.threshold),
    });
  });

  // Add worker nodes
  workers.forEach(w => {
    nodes.push({
      id: `worker-${w.id}`,
      label: w.name,
      type: "WORKER",
      riskScore: 50,
      x: 150 + Math.random() * 50,
      y: 150 + Math.random() * 50,
    });
    if (w.zoneId) {
      edges.push({
        id: `e-worker-${w.id}`,
        source: `worker-${w.id}`,
        target: `zone-${w.zoneId}`,
        label: "present in",
        weight: 0.6,
        riskPropagation: 0.4,
      });
    }
  });

  // Add incident nodes
  incidents.forEach(inc => {
    nodes.push({
      id: `incident-${inc.id}`,
      label: inc.title,
      type: "INCIDENT",
      riskScore: inc.riskScore,
      x: 300,
      y: 100,
    });
    edges.push({
      id: `e-incident-${inc.id}`,
      source: `zone-${inc.zoneId}`,
      target: `incident-${inc.id}`,
      label: "triggers",
      weight: inc.riskScore / 100,
      riskPropagation: inc.riskScore / 100,
    });
  });

  res.json({ nodes, edges, timestamp: new Date().toISOString() });
});

router.get("/risk/compound", async (req, res): Promise<void> => {
  const zones = await db.select().from(zonesTable);
  const sensors = await db.select().from(sensorsTable);
  const workers = await db.select().from(workersTable).where(eq(workersTable.status, "ON_SITE"));
  const permits = await db.select().from(permitsTable).where(eq(permitsTable.status, "ACTIVE"));
  const incidents = await db.select().from(incidentsTable).where(eq(incidentsTable.status, "ACTIVE"));

  const alertingSensors = sensors.filter(s => s.alerting);
  const sensorScore = alertingSensors.length > 0 ? Math.min(100, alertingSensors.length * 15 + 20) : 5;
  const workerScore = workers.length > 3 ? 70 : workers.length * 15;
  const permitScore = permits.length > 1 ? 60 : permits.length * 25;
  const incidentScore = incidents.length > 0 ? 80 : 0;

  const overallScore = Math.min(100, sensorScore * 0.3 + workerScore * 0.2 + permitScore * 0.2 + incidentScore * 0.3);

  let riskLevel = "LOW";
  if (overallScore >= 80) riskLevel = "CRITICAL";
  else if (overallScore >= 60) riskLevel = "HIGH";
  else if (overallScore >= 30) riskLevel = "ELEVATED";

  res.json({
    overallScore: Math.round(overallScore * 10) / 10,
    riskLevel,
    factors: [
      {
        name: "Sensor Alerts",
        score: sensorScore,
        weight: 0.3,
        contribution: sensorScore * 0.3,
        description: `${alertingSensors.length} sensor(s) currently alerting above threshold`,
      },
      {
        name: "Worker Exposure",
        score: workerScore,
        weight: 0.2,
        contribution: workerScore * 0.2,
        description: `${workers.length} worker(s) currently on site`,
      },
      {
        name: "Active Permits",
        score: permitScore,
        weight: 0.2,
        contribution: permitScore * 0.2,
        description: `${permits.length} active work permit(s)`,
      },
      {
        name: "Active Incidents",
        score: incidentScore,
        weight: 0.3,
        contribution: incidentScore * 0.3,
        description: `${incidents.length} incident(s) under active monitoring`,
      },
    ],
    timestamp: new Date().toISOString(),
  });
});

export default router;
