import { Router, Request, Response } from "express";
import { db, companiesTable } from "@workspace/db";
import { logger } from "../lib/logger";

const router = Router();

router.get("/", async (_req: Request, res: Response) => {
  try {
    const rows = await db.select().from(companiesTable);
    res.json(rows.map(r => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })));
  } catch (err) {
    logger.error({ err }, "Get companies error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.post("/", async (req: Request, res: Response) => {
  try {
    const { nom, email, telephone, adresse, categorie, ville, description, siteWeb } = req.body;
    if (!nom || !email || !categorie) {
      res.status(400).json({ error: "Champs requis: nom, email, categorie" });
      return;
    }
    const [company] = await db.insert(companiesTable).values({
      nom,
      email,
      telephone: telephone || null,
      adresse: adresse || null,
      categorie,
      ville: ville || null,
      description: description || null,
      siteWeb: siteWeb || null,
    }).returning();
    res.status(201).json({
      ...company,
      createdAt: company.createdAt.toISOString(),
    });
  } catch (err) {
    logger.error({ err }, "Create company error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
