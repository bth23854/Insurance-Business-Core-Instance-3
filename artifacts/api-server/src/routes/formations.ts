import { Router, Request, Response } from "express";
import { db, formationsTable, formationEnrollmentsTable, notificationsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

router.get("/", async (req: Request, res: Response) => {
  try {
    const diplome = req.query.diplome as string | undefined;
    const schoolUserId = req.query.schoolUserId ? parseInt(req.query.schoolUserId as string) : undefined;
    let rows;
    if (schoolUserId) {
      rows = await db.select().from(formationsTable).where(eq(formationsTable.schoolUserId, schoolUserId));
    } else if (diplome) {
      rows = await db.select().from(formationsTable).where(eq(formationsTable.diplome, diplome));
    } else {
      rows = await db.select().from(formationsTable);
    }
    res.json(rows);
  } catch (err) {
    logger.error({ err }, "Get formations error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.post("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.userRole !== "admin" && req.userProfileType !== "ecole") {
      res.status(403).json({ error: "Seules les écoles peuvent créer des formations" });
      return;
    }
    const { titre, description, diplome, duree, etablissement, niveau, debouches, programme, prix, places } = req.body;
    if (!titre || !description || !diplome || !duree || !etablissement || !niveau) {
      res.status(400).json({ error: "Champs requis manquants" });
      return;
    }
    const [formation] = await db.insert(formationsTable).values({
      titre, description, diplome, duree, etablissement,
      schoolUserId: req.userId || null,
      niveau, debouches: debouches || [], programme: programme || [],
      prix: prix || null, places: places ? parseInt(places) : null,
    }).returning();
    res.status(201).json(formation);
  } catch (err) {
    logger.error({ err }, "Create formation error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.delete("/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const [formation] = await db.select().from(formationsTable).where(eq(formationsTable.id, id)).limit(1);
    if (!formation) { res.status(404).json({ error: "Formation introuvable" }); return; }
    if (req.userRole !== "admin" && formation.schoolUserId !== req.userId) {
      res.status(403).json({ error: "Accès refusé" });
      return;
    }
    await db.delete(formationEnrollmentsTable).where(eq(formationEnrollmentsTable.formationId, id));
    await db.delete(formationsTable).where(eq(formationsTable.id, id));
    res.json({ message: "Formation supprimée" });
  } catch (err) {
    logger.error({ err }, "Delete formation error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/:id/inscriptions", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const formationId = parseInt(req.params.id);
    const [formation] = await db.select().from(formationsTable).where(eq(formationsTable.id, formationId)).limit(1);
    if (!formation) { res.status(404).json({ error: "Formation introuvable" }); return; }
    if (req.userRole !== "admin" && formation.schoolUserId !== req.userId) {
      res.status(403).json({ error: "Accès refusé" });
      return;
    }
    const inscriptions = await db.select().from(formationEnrollmentsTable)
      .where(eq(formationEnrollmentsTable.formationId, formationId));
    res.json(inscriptions.map(i => ({ ...i, createdAt: i.createdAt.toISOString() })));
  } catch (err) {
    logger.error({ err }, "Get enrollments error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.post("/:id/inscriptions", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const formationId = parseInt(req.params.id);
    const { motivation, niveauActuel, experience, telephone } = req.body;
    const existing = await db.select().from(formationEnrollmentsTable)
      .where(and(
        eq(formationEnrollmentsTable.formationId, formationId),
        eq(formationEnrollmentsTable.userId, req.userId!)
      )).limit(1);
    if (existing.length > 0) {
      res.status(400).json({ error: "Vous êtes déjà inscrit à cette formation" });
      return;
    }
    const [enrollment] = await db.insert(formationEnrollmentsTable).values({
      formationId, userId: req.userId!, userName: req.userName!,
      userEmail: req.userEmail!, motivation: motivation || null,
      niveauActuel: niveauActuel || null, experience: experience || null,
      telephone: telephone || null, statut: "en_attente",
    }).returning();

    const [formation] = await db.select().from(formationsTable).where(eq(formationsTable.id, formationId)).limit(1);
    if (formation?.schoolUserId) {
      await db.insert(notificationsTable).values({
        userId: formation.schoolUserId,
        type: "inscription",
        title: "Nouvelle inscription",
        message: `${req.userName} s'est inscrit à la formation "${formation.titre}"`,
        link: `/tableau-de-bord`,
      });
    }
    res.status(201).json({ ...enrollment, createdAt: enrollment.createdAt.toISOString() });
  } catch (err) {
    logger.error({ err }, "Create enrollment error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.delete("/:id/inscriptions/:enrollId", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const formationId = parseInt(req.params.id);
    const enrollId = parseInt(req.params.enrollId);
    const [formation] = await db.select().from(formationsTable).where(eq(formationsTable.id, formationId)).limit(1);
    if (!formation) { res.status(404).json({ error: "Formation introuvable" }); return; }
    if (req.userRole !== "admin" && formation.schoolUserId !== req.userId) {
      res.status(403).json({ error: "Accès refusé" });
      return;
    }
    await db.delete(formationEnrollmentsTable).where(eq(formationEnrollmentsTable.id, enrollId));
    res.json({ message: "Inscription supprimée" });
  } catch (err) {
    logger.error({ err }, "Delete enrollment error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/mes-inscriptions", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const inscriptions = await db.select().from(formationEnrollmentsTable)
      .where(eq(formationEnrollmentsTable.userId, req.userId!));
    res.json(inscriptions.map(i => ({ ...i, createdAt: i.createdAt.toISOString() })));
  } catch (err) {
    logger.error({ err }, "Get my enrollments error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
