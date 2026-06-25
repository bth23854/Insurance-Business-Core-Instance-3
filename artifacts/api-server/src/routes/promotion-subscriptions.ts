import { Router, Response } from "express";
import { db, promotionSubscriptionsTable, promotionsTable } from "@workspace/db";
import { eq, desc, and, sql } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

// Mes promotions souscrites
router.get("/mes-promos", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(promotionSubscriptionsTable)
      .where(eq(promotionSubscriptionsTable.userId, req.userId!))
      .orderBy(desc(promotionSubscriptionsTable.subscribedAt));
    res.json(rows.map(r => ({ ...r, subscribedAt: r.subscribedAt.toISOString() })));
  } catch (err) {
    logger.error({ err }, "Get my promo subscriptions error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Stats souscriptions d'une promotion (compagnie)
router.get("/compagnie/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.userProfileType !== "compagnie" && req.userRole !== "admin") {
      res.status(403).json({ error: "Accès réservé aux compagnies" });
      return;
    }
    const companyId = parseInt(req.params.id);
    const rows = await db.select().from(promotionSubscriptionsTable)
      .where(eq(promotionSubscriptionsTable.companyId, companyId))
      .orderBy(desc(promotionSubscriptionsTable.subscribedAt));
    res.json(rows.map(r => ({ ...r, subscribedAt: r.subscribedAt.toISOString() })));
  } catch (err) {
    logger.error({ err }, "Get company promo subscriptions error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Stats par promotion
router.get("/promo/:id/stats", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const promotionId = parseInt(req.params.id);
    const rows = await db.select().from(promotionSubscriptionsTable)
      .where(eq(promotionSubscriptionsTable.promotionId, promotionId))
      .orderBy(desc(promotionSubscriptionsTable.subscribedAt));
    const [{ count }] = await db.select({ count: sql<number>`count(*)` })
      .from(promotionSubscriptionsTable)
      .where(eq(promotionSubscriptionsTable.promotionId, promotionId));
    res.json({ total: Number(count), subscribers: rows.map(r => ({ ...r, subscribedAt: r.subscribedAt.toISOString() })) });
  } catch (err) {
    logger.error({ err }, "Get promo stats error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Souscrire à une promotion
router.post("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { promotionId, promotionTitre, companyId, companyName } = req.body;
    if (!promotionId || !promotionTitre || !companyId || !companyName) {
      res.status(400).json({ error: "Champs requis manquants" });
      return;
    }

    // Vérifier si déjà souscrit
    const existing = await db.select({ id: promotionSubscriptionsTable.id })
      .from(promotionSubscriptionsTable)
      .where(
        and(
          eq(promotionSubscriptionsTable.userId, req.userId!),
          eq(promotionSubscriptionsTable.promotionId, parseInt(promotionId))
        )
      ).limit(1);

    if (existing.length > 0) {
      res.status(400).json({ error: "Vous avez déjà souscrit à cette promotion" });
      return;
    }

    const [sub] = await db.insert(promotionSubscriptionsTable).values({
      userId: req.userId!,
      userName: req.userName || "Utilisateur",
      userEmail: req.userEmail || "",
      promotionId: parseInt(promotionId),
      promotionTitre,
      companyId: parseInt(companyId),
      companyName,
    }).returning();

    res.status(201).json({ ...sub, subscribedAt: sub.subscribedAt.toISOString() });
  } catch (err) {
    logger.error({ err }, "Create promo subscription error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Se désabonner d'une promotion
router.delete("/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const [sub] = await db.select().from(promotionSubscriptionsTable)
      .where(eq(promotionSubscriptionsTable.id, id)).limit(1);
    if (!sub) { res.status(404).json({ error: "Souscription introuvable" }); return; }
    if (sub.userId !== req.userId && req.userRole !== "admin") {
      res.status(403).json({ error: "Accès refusé" }); return;
    }
    await db.delete(promotionSubscriptionsTable).where(eq(promotionSubscriptionsTable.id, id));
    res.json({ message: "Désabonné avec succès" });
  } catch (err) {
    logger.error({ err }, "Delete promo subscription error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
