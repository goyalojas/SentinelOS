import { Router, type IRouter } from "express";
import { db, sensorsTable, sensorReadingsTable, zonesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router: IRouter = Router();

router.get("/sensors", async (req, res): Promise<void> => {
  const { zoneId, type } = req.query;
  let query = db.select().from(sensorsTable);
  const sensors = await db.select().from(sensorsTable);
  const zones = await db.select().from(zonesTable);
  const zoneMap = new Map(zones.map(z => [z.id, z.name]));

  let filtered = sensors;
  if (zoneId) filtered = filtered.filter(s => s.zoneId === parseInt(String(zoneId), 10));
  if (type) filtered = filtered.filter(s => s.type === String(type));

  res.json(filtered.map(s => ({
    id: s.id,
    zoneId: s.zoneId,
    zoneName: zoneMap.get(s.zoneId) ?? "Unknown",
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
  })));
});

router.get("/sensors/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [sensor] = await db.select().from(sensorsTable).where(eq(sensorsTable.id, id));
  if (!sensor) { res.status(404).json({ error: "Sensor not found" }); return; }

  const [zone] = await db.select().from(zonesTable).where(eq(zonesTable.id, sensor.zoneId));
  const readings = await db
    .select()
    .from(sensorReadingsTable)
    .where(eq(sensorReadingsTable.sensorId, id))
    .orderBy(desc(sensorReadingsTable.timestamp))
    .limit(60);

  res.json({
    id: sensor.id,
    zoneId: sensor.zoneId,
    zoneName: zone?.name ?? "Unknown",
    name: sensor.name,
    type: sensor.type,
    unit: sensor.unit,
    currentValue: sensor.currentValue,
    threshold: sensor.threshold,
    status: sensor.status,
    alerting: sensor.alerting,
    lastUpdated: sensor.lastUpdated.toISOString(),
    readings: readings.map(r => ({
      id: r.id,
      sensorId: r.sensorId,
      value: r.value,
      timestamp: r.timestamp.toISOString(),
    })),
  });
});

router.get("/sensors/:id/readings", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const readings = await db
    .select()
    .from(sensorReadingsTable)
    .where(eq(sensorReadingsTable.sensorId, id))
    .orderBy(desc(sensorReadingsTable.timestamp))
    .limit(60);

  res.json(readings.map(r => ({
    id: r.id,
    sensorId: r.sensorId,
    value: r.value,
    timestamp: r.timestamp.toISOString(),
  })));
});

export default router;
