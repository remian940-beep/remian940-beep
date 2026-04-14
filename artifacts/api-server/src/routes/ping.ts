import { Router, type IRouter } from "express";

const router: IRouter = Router();

router.get("/ping", async (_req, res): Promise<void> => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

export default router;
