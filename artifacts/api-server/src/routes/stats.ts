import { Router, Request, Response } from "express";
import { db, usersTable, brokersTable, formationsTable, insuranceTypesTable, companiesTable, podcastsTable } from "@workspace/db";
import { sql } from "drizzle-orm";
import { logger } from "../lib/logger";

const router = Router();

router.get("/", async (_req: Request, res: Response) => {
  try {
    const [brokers, companies, formations, podcasts, users, insurance] = await Promise.all([
      db.select({ count: sql<number>`count(*)` }).from(brokersTable),
      db.select({ count: sql<number>`count(*)` }).from(companiesTable),
      db.select({ count: sql<number>`count(*)` }).from(formationsTable),
      db.select({ count: sql<number>`count(*)` }).from(podcastsTable),
      db.select({ count: sql<number>`count(*)` }).from(usersTable),
      db.select({ count: sql<number>`count(*)` }).from(insuranceTypesTable),
    ]);
    res.json({
      totalBrokers: Number(brokers[0].count),
      totalCompanies: Number(companies[0].count),
      totalFormations: Number(formations[0].count),
      totalPodcasts: Number(podcasts[0].count),
      totalUsers: Number(users[0].count),
      insuranceTypes: Number(insurance[0].count),
    });
  } catch (err) {
    logger.error({ err }, "Get stats error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
