import { Router, Request, Response } from "express";
import { db, promotionsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

router.get("/", async (_req: Request, res: Response) => {
  try {
    const rows = await db.select().from(promotionsTable).orderBy(promotionsTable.createdAt);
    res.json(rows.map(r => ({
      ...r,
      dateDebut: r.dateDebut.toISOString(),
      dateExpiration: r.dateExpiration.toISOString(),
      createdAt: r.createdAt.toISOString(),
    })));
  } catch (err) {
    logger.error({ err }, "Get promotions error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/categorie/:cat", async (req: Request, res: Response) => {
  try {
    const rows = await db.select().from(promotionsTable)
      .where(and(eq(promotionsTable.categorieAssurance, req.params.cat), eq(promotionsTable.isActive, true)));
    res.json(rows.map(r => ({
      ...r,
      dateDebut: r.dateDebut.toISOString(),
      dateExpiration: r.dateExpiration.toISOString(),
      createdAt: r.createdAt.toISOString(),
    })));
  } catch (err) {
    logger.error({ err }, "Get promotions by category error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/compagnie/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const compagnieId = parseInt(req.params.id);
    const rows = await db.select().from(promotionsTable).where(eq(promotionsTable.compagnieId, compagnieId));
    res.json(rows.map(r => ({
      ...r,
      dateDebut: r.dateDebut.toISOString(),
      dateExpiration: r.dateExpiration.toISOString(),
      createdAt: r.createdAt.toISOString(),
    })));
  } catch (err) {
    logger.error({ err }, "Get promotions by company error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.post("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.userRole !== "admin" && req.userProfileType !== "compagnie") {
      res.status(403).json({ error: "Seules les compagnies peuvent créer des promotions" });
      return;
    }
    const { titre, description, codePromo, reduction, dateDebut, dateExpiration, compagnieId, compagnieNom, categorieAssurance } = req.body;
    if (!titre || !codePromo || !reduction || !dateDebut || !dateExpiration || !compagnieNom || !categorieAssurance) {
      res.status(400).json({ error: "Champs requis manquants" });
      return;
    }
    const [promo] = await db.insert(promotionsTable).values({
      titre, description: description || "", codePromo, reduction,
      dateDebut: new Date(dateDebut), dateExpiration: new Date(dateExpiration),
      compagnieId: compagnieId ? parseInt(compagnieId) : req.userId!,
      compagnieNom, categorieAssurance, isActive: true,
    }).returning();
    res.status(201).json({
      ...promo,
      dateDebut: promo.dateDebut.toISOString(),
      dateExpiration: promo.dateExpiration.toISOString(),
      createdAt: promo.createdAt.toISOString(),
    });
  } catch (err) {
    logger.error({ err }, "Create promotion error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.delete("/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (req.userRole !== "admin" && req.userProfileType !== "compagnie") {
      res.status(403).json({ error: "Accès refusé" });
      return;
    }
    await db.delete(promotionsTable).where(eq(promotionsTable.id, id));
    res.json({ message: "Promotion supprimée" });
  } catch (err) {
    logger.error({ err }, "Delete promotion error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
