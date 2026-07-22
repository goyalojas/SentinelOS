import { Router, type IRouter } from "express";
import { db, zonesTable, sensorsTable, workersTable, permitsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/zones", async (_req, res): Promise<void> => {
  const zones = await db.select().from(zonesTable).orderBy(zonesTable.id);
  res.json(zones.map(z => ({
    id: z.id,
    name: z.name,
    description: z.description,
    type: z.type,
    riskLevel: z.riskLevel,
    riskScore: z.riskScore,
    x: z.x,
    y: z.y,
    width: z.width,
    height: z.height,
  })));
});

router.get("/zones/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [zone] = await db.select().from(zonesTable).where(eq(zonesTable.id, id));
  if (!zone) { res.status(404).json({ error: "Zone not found" }); return; }

  const sensors = await db.select().from(sensorsTable).where(eq(sensorsTable.zoneId, id));
  const workers = await db.select().from(workersTable).where(eq(workersTable.zoneId, id));
  const permits = await db.select().from(permitsTable).where(eq(permitsTable.zoneId, id));

  res.json({
    id: zone.id,
    name: zone.name,
    description: zone.description,
    type: zone.type,
    riskLevel: zone.riskLevel,
    riskScore: zone.riskScore,
    x: zone.x,
    y: zone.y,
    width: zone.width,
    height: zone.height,
    activeIncidentId: zone.activeIncidentId ?? null,
    workers: workers.map(w => ({
      id: w.id,
      name: w.name,
      role: w.role,
      badgeId: w.badgeId,
      status: w.status,
      zoneId: w.zoneId ?? null,
      zoneName: zone.name,
      enteredAt: w.enteredAt?.toISOString() ?? null,
    })),
    sensors: sensors.map(s => ({
      id: s.id,
      zoneId: s.zoneId,
      zoneName: zone.name,
      name: s.name,
      type: s.type,
      unit: s.unit,
      currentValue: s.currentValue,
      threshold: s.threshold,
      status: s.status,
      alerting: s.alerting,
      lastUpdated: s.lastUpdated.toISOString(),
      x: s.x,
      y: s.y,
    })),
    permits: permits.map(p => ({
      id: p.id,
      title: p.title,
      type: p.type,
      status: p.status,
      zoneId: p.zoneId,
      zoneName: zone.name,
      issuedBy: p.issuedBy,
      workDescription: p.workDescription,
      validFrom: p.validFrom.toISOString(),
      validTo: p.validTo.toISOString(),
      workerIds: [],
    })),
  });
});

export default router;
