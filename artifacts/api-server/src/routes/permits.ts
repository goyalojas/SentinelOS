import { Router, type IRouter } from "express";
import { db, permitsTable, permitWorkersTable, zonesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

async function formatPermit(p: typeof permitsTable.$inferSelect, zoneName: string): Promise<object> {
  const pws = await db.select().from(permitWorkersTable).where(eq(permitWorkersTable.permitId, p.id));
  return {
    id: p.id,
    title: p.title,
    type: p.type,
    status: p.status,
    zoneId: p.zoneId,
    zoneName,
    issuedBy: p.issuedBy,
    workDescription: p.workDescription,
    validFrom: p.validFrom.toISOString(),
    validTo: p.validTo.toISOString(),
    workerIds: pws.map(pw => pw.workerId),
  };
}

router.get("/permits", async (req, res): Promise<void> => {
  const { status, zoneId } = req.query;
  const permits = await db.select().from(permitsTable);
  const zones = await db.select().from(zonesTable);
  const zoneMap = new Map(zones.map(z => [z.id, z.name]));

  let filtered = permits;
  if (status) filtered = filtered.filter(p => p.status === String(status));
  if (zoneId) filtered = filtered.filter(p => p.zoneId === parseInt(String(zoneId), 10));

  const result = await Promise.all(
    filtered.map(p => formatPermit(p, zoneMap.get(p.zoneId) ?? "Unknown"))
  );
  res.json(result);
});

router.post("/permits", async (req, res): Promise<void> => {
  const { title, type, zoneId, issuedBy, workDescription, validFrom, validTo, workerIds } = req.body;
  if (!title || !zoneId || !issuedBy || !workDescription || !validFrom || !validTo) {
    res.status(400).json({ error: "Missing required fields" }); return;
  }

  const [zone] = await db.select().from(zonesTable).where(eq(zonesTable.id, zoneId));
  if (!zone) { res.status(404).json({ error: "Zone not found" }); return; }

  const [permit] = await db.insert(permitsTable).values({
    title,
    type: type ?? "GENERAL",
    zoneId,
    issuedBy,
    workDescription,
    validFrom: new Date(validFrom),
    validTo: new Date(validTo),
    status: "PENDING",
  }).returning();

  if (Array.isArray(workerIds)) {
    for (const wid of workerIds) {
      await db.insert(permitWorkersTable).values({ permitId: permit.id, workerId: wid });
    }
  }

  res.status(201).json(await formatPermit(permit, zone.name));
});

router.get("/permits/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [permit] = await db.select().from(permitsTable).where(eq(permitsTable.id, id));
  if (!permit) { res.status(404).json({ error: "Permit not found" }); return; }

  const [zone] = await db.select().from(zonesTable).where(eq(zonesTable.id, permit.zoneId));
  res.json(await formatPermit(permit, zone?.name ?? "Unknown"));
});

router.patch("/permits/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { status, workDescription, validTo } = req.body;
  const updates: Record<string, unknown> = {};
  if (status) updates.status = status;
  if (workDescription) updates.workDescription = workDescription;
  if (validTo) updates.validTo = new Date(validTo);

  const [permit] = await db.update(permitsTable).set(updates).where(eq(permitsTable.id, id)).returning();
  if (!permit) { res.status(404).json({ error: "Permit not found" }); return; }

  const [zone] = await db.select().from(zonesTable).where(eq(zonesTable.id, permit.zoneId));
  res.json(await formatPermit(permit, zone?.name ?? "Unknown"));
});

export default router;
