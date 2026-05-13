import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import metersRouter from "./meters.js";
import rechargesRouter from "./recharges.js";
import alertsRouter from "./alerts.js";
import usersRouter from "./users.js";
import adminRouter from "./admin.js";
import invitationsRouter from "./invitations.js";
import settingsRouter from "./settings.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(metersRouter);
router.use(rechargesRouter);
router.use(alertsRouter);
router.use(usersRouter);
router.use(adminRouter);
router.use(invitationsRouter);
router.use(settingsRouter);

export default router;
