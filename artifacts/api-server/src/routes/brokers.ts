import { Router, Request, Response } from "express";
import { db, brokersTable } from "@workspace/db";
import { ilike, or, eq, sql } from "drizzle-orm";
import { logger } from "../lib/logger";

const router = Router();

router.get("/", async (req: Request, res: Response) => {
  try {
    const search = req.query.search as string | undefined;
    const localite = req.query.localite as string | undefined;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    let query = db.select().from(brokersTable);
    let countQuery = db.select({ count: sql<number>`count(*)` }).from(brokersTable);

    const conditions: ReturnType<typeof ilike>[] = [];
    if (search) {
      const like = `%${search}%`;
      conditions.push(
        or(
          ilike(brokersTable.societe, like),
          ilike(brokersTable.responsable, like),
          ilike(brokersTable.telephone, like)
        )!
      );
    }
    if (localite) {
      conditions.push(ilike(brokersTable.localite, `%${localite}%`));
    }

    let rows;
    let total = 0;

    if (conditions.length > 0) {
      let q = query;
      let cq = countQuery;
      for (const cond of conditions) {
        q = q.where(cond) as typeof q;
        cq = cq.where(cond) as typeof cq;
      }
      const [dataRows, countRows] = await Promise.all([q.limit(limit).offset(offset), cq]);
      rows = dataRows;
      total = Number(countRows[0]?.count ?? 0);
    } else {
      const [dataRows, countRows] = await Promise.all([query.limit(limit).offset(offset), countQuery]);
      rows = dataRows;
      total = Number(countRows[0]?.count ?? 0);
    }

    res.json({ data: rows, total, page, limit });
  } catch (err) {
    logger.error({ err }, "Get brokers error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const [broker] = await db.select().from(brokersTable).where(eq(brokersTable.id, id)).limit(1);
    if (!broker) {
      res.status(404).json({ error: "Courtier introuvable" });
      return;
    }
    res.json(broker);
  } catch (err) {
    logger.error({ err }, "Get broker error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
