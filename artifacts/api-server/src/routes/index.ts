import { Router, type IRouter } from "express";
import healthRouter from "./health";
import plantRouter from "./plant";
import zonesRouter from "./zones";
import sensorsRouter from "./sensors";
import workersRouter from "./workers";
import permitsRouter from "./permits";
import incidentsRouter from "./incidents";
import simulationRouter from "./simulation";

const router: IRouter = Router();

router.use(healthRouter);
router.use(plantRouter);
router.use(zonesRouter);
router.use(sensorsRouter);
router.use(workersRouter);
router.use(permitsRouter);
router.use(incidentsRouter);
router.use(simulationRouter);

export default router;
