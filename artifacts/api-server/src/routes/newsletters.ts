import { Router, Request, Response } from "express";
import { db, newsletterSubscriptionsTable, newsletterEditionsTable, usersTable } from "@workspace/db";
import { eq, desc, or } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const ALLOWED_AUTHORS = ["admin", "bloggueur", "journaliste", "compagnie"];

const router = Router();

router.post("/subscribe", async (req: Request, res: Response) => {
  try {
    const { email, name } = req.body;
    if (!email) { res.status(400).json({ error: "Email requis" }); return; }
    const [sub] = await db.insert(newsletterSubscriptionsTable).values({ email, name }).onConflictDoNothing().returning();
    if (!sub) { res.status(400).json({ error: "Email déjà inscrit" }); return; }
    res.status(201).json({ message: "Inscription réussie", sub });
  } catch (err) {
    logger.error({ err }, "Subscribe error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.post("/unsubscribe", async (req: Request, res: Response) => {
  try {
    const { email } = req.body;
    if (!email) { res.status(400).json({ error: "Email requis" }); return; }
    await db.update(newsletterSubscriptionsTable).set({ isActive: false }).where(eq(newsletterSubscriptionsTable.email, email));
    res.json({ message: "Désinscription réussie" });
  } catch (err) {
    logger.error({ err }, "Unsubscribe error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/editions", async (_req: Request, res: Response) => {
  try {
    const editions = await db.select().from(newsletterEditionsTable)
      .where(eq(newsletterEditionsTable.isPublished, true))
      .orderBy(desc(newsletterEditionsTable.createdAt));
    res.json(editions.map(e => ({ ...e, createdAt: e.createdAt.toISOString(), sentAt: e.sentAt ? e.sentAt.toISOString() : null })));
  } catch (err) {
    logger.error({ err }, "Get editions error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/mes-editions", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const editions = await db.select().from(newsletterEditionsTable)
      .where(eq(newsletterEditionsTable.authorId, req.userId!))
      .orderBy(desc(newsletterEditionsTable.createdAt));
    res.json(editions.map(e => ({ ...e, createdAt: e.createdAt.toISOString(), sentAt: e.sentAt ? e.sentAt.toISOString() : null })));
  } catch (err) {
    logger.error({ err }, "Get my editions error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.post("/editions", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const profileType = req.userProfileType || req.userRole || "";
    if (!ALLOWED_AUTHORS.includes(profileType)) {
      res.status(403).json({ error: "Accès refusé. Seuls blogueurs, journalistes, compagnies et admin peuvent publier." });
      return;
    }
    const { title, content, excerpt, isPublished } = req.body;
    if (!title || !content) { res.status(400).json({ error: "Titre et contenu requis" }); return; }
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!)).limit(1);
    const [edition] = await db.insert(newsletterEditionsTable).values({
      title, content, excerpt: excerpt || null,
      authorId: req.userId!, authorName: user?.name || "Auteur",
      authorProfileType: user?.profileType || "bloggueur",
      isPublished: isPublished === true,
    }).returning();
    res.status(201).json({ ...edition, createdAt: edition.createdAt.toISOString(), sentAt: edition.sentAt ? edition.sentAt.toISOString() : null });
  } catch (err) {
    logger.error({ err }, "Create edition error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.patch("/editions/:id/publish", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const [edition] = await db.select().from(newsletterEditionsTable).where(eq(newsletterEditionsTable.id, id)).limit(1);
    if (!edition) { res.status(404).json({ error: "Édition introuvable" }); return; }
    if (edition.authorId !== req.userId && req.userRole !== "admin") {
      res.status(403).json({ error: "Accès refusé" }); return;
    }
    const [updated] = await db.update(newsletterEditionsTable)
      .set({ isPublished: true, isSent: true, sentAt: new Date() })
      .where(eq(newsletterEditionsTable.id, id)).returning();
    res.json({ ...updated, createdAt: updated.createdAt.toISOString(), sentAt: updated.sentAt ? updated.sentAt.toISOString() : null });
  } catch (err) {
    logger.error({ err }, "Publish edition error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.delete("/editions/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const [edition] = await db.select().from(newsletterEditionsTable).where(eq(newsletterEditionsTable.id, id)).limit(1);
    if (!edition) { res.status(404).json({ error: "Édition introuvable" }); return; }
    if (edition.authorId !== req.userId && req.userRole !== "admin") {
      res.status(403).json({ error: "Accès refusé" }); return;
    }
    await db.delete(newsletterEditionsTable).where(eq(newsletterEditionsTable.id, id));
    res.json({ message: "Édition supprimée" });
  } catch (err) {
    logger.error({ err }, "Delete edition error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/subscribers", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.userRole !== "admin") { res.status(403).json({ error: "Accès refusé" }); return; }
    const subs = await db.select().from(newsletterSubscriptionsTable).where(eq(newsletterSubscriptionsTable.isActive, true));
    res.json({ data: subs, total: subs.length });
  } catch (err) {
    logger.error({ err }, "Get subscribers error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
