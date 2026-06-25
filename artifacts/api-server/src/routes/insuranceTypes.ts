import { Router, Request, Response } from "express";
import { db, insuranceTypesTable } from "@workspace/db";
import { logger } from "../lib/logger";

const router = Router();

router.get("/", async (_req: Request, res: Response) => {
  try {
    const rows = await db.select().from(insuranceTypesTable);
    res.json(rows);
  } catch (err) {
    logger.error({ err }, "Get insurance types error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
