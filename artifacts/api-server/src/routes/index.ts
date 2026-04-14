import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import groupsRouter from "./groups";
import paymentsRouter from "./payments";
import dashboardRouter from "./dashboard";
import adminRouter from "./admin";
import pingRouter from "./ping";

const router: IRouter = Router();

router.use(healthRouter);
router.use(pingRouter);
router.use(authRouter);
router.use(groupsRouter);
router.use(paymentsRouter);
router.use(dashboardRouter);
router.use(adminRouter);

export default router;
