import { Router, type IRouter } from "express";
import { db, workersTable, zonesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/workers", async (_req, res): Promise<void> => {
  const workers = await db.select().from(workersTable);
  const zones = await db.select().from(zonesTable);
  const zoneMap = new Map(zones.map(z => [z.id, z.name]));

  res.json(workers.map(w => ({
    id: w.id,
    name: w.name,
    role: w.role,
    badgeId: w.badgeId,
    status: w.status,
    zoneId: w.zoneId ?? null,
    zoneName: w.zoneId ? (zoneMap.get(w.zoneId) ?? null) : null,
    enteredAt: w.enteredAt?.toISOString() ?? null,
  })));
});

export default router;
