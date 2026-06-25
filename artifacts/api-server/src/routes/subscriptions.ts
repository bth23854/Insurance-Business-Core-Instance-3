import { Router, Response } from "express";
import { db, insuranceSubscriptionsTable, usersTable, notificationsTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

// Mes souscriptions (utilisateur connecté)
router.get("/mes-souscriptions", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(insuranceSubscriptionsTable)
      .where(eq(insuranceSubscriptionsTable.userId, req.userId!))
      .orderBy(desc(insuranceSubscriptionsTable.createdAt));
    res.json(rows.map(r => ({ ...r, createdAt: r.createdAt.toISOString() })));
  } catch (err) {
    logger.error({ err }, "Get my subscriptions error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Inscrits à ma compagnie
router.get("/compagnie", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.userProfileType !== "compagnie" && req.userRole !== "admin") {
      res.status(403).json({ error: "Accès réservé aux compagnies" });
      return;
    }
    const rows = await db.select().from(insuranceSubscriptionsTable)
      .where(eq(insuranceSubscriptionsTable.companyId, req.userId!))
      .orderBy(desc(insuranceSubscriptionsTable.createdAt));
    res.json(rows.map(r => ({ ...r, createdAt: r.createdAt.toISOString() })));
  } catch (err) {
    logger.error({ err }, "Get company subscriptions error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Souscrire à une compagnie
router.post("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { companyId, companyName, category } = req.body;
    if (!companyId || !companyName || !category) {
      res.status(400).json({ error: "Champs requis: companyId, companyName, category" });
      return;
    }

    // Vérifier si déjà souscrit
    const existing = await db.select({ id: insuranceSubscriptionsTable.id })
      .from(insuranceSubscriptionsTable)
      .where(
        and(
          eq(insuranceSubscriptionsTable.userId, req.userId!),
          eq(insuranceSubscriptionsTable.companyId, parseInt(companyId))
        )
      ).limit(1);

    if (existing.length > 0) {
      res.status(400).json({ error: "Vous avez déjà souscrit à cette compagnie" });
      return;
    }

    // Récupérer email de l'utilisateur
    const [user] = await db.select({ email: usersTable.email }).from(usersTable)
      .where(eq(usersTable.id, req.userId!)).limit(1);

    const [sub] = await db.insert(insuranceSubscriptionsTable).values({
      userId: req.userId!,
      userName: req.userName || "Utilisateur",
      userEmail: user?.email || req.userEmail || "",
      userProfileType: req.userProfileType || "client",
      companyId: parseInt(companyId),
      companyName,
      category,
      statut: "en_attente",
    }).returning();

    // Mettre à jour le statut assurance de l'utilisateur
    await db.update(usersTable).set({
      insuranceCompanyId: parseInt(companyId),
      insuranceCompanyName: companyName,
      insuranceStatus: "pending",
    }).where(eq(usersTable.id, req.userId!));

    // Notifier la compagnie
    await db.insert(notificationsTable).values({
      userId: parseInt(companyId),
      type: "souscription",
      title: "Nouvelle souscription",
      message: `${req.userName} souhaite souscrire à votre compagnie (${category}).`,
      link: "/tableau-de-bord",
    }).catch(() => {});

    res.status(201).json({ ...sub, createdAt: sub.createdAt.toISOString() });
  } catch (err) {
    logger.error({ err }, "Create subscription error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Valider une souscription (compagnie)
router.patch("/:id/validate", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.userProfileType !== "compagnie" && req.userRole !== "admin") {
      res.status(403).json({ error: "Accès réservé aux compagnies" });
      return;
    }
    const { notes } = req.body;
    const id = parseInt(req.params.id);
    const [sub] = await db.update(insuranceSubscriptionsTable)
      .set({ statut: "validé", notes: notes || null })
      .where(eq(insuranceSubscriptionsTable.id, id))
      .returning();

    // Mettre à jour le statut de l'utilisateur
    await db.update(usersTable).set({ insuranceStatus: "approved" })
      .where(eq(usersTable.id, sub.userId));

    await db.insert(notificationsTable).values({
      userId: sub.userId,
      type: "souscription",
      title: "Souscription validée !",
      message: `Votre souscription à ${sub.companyName} a été validée. Vous êtes maintenant assuré(e).`,
      link: "/tableau-de-bord",
    }).catch(() => {});

    res.json({ ...sub, createdAt: sub.createdAt.toISOString() });
  } catch (err) {
    logger.error({ err }, "Validate subscription error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Rejeter une souscription (compagnie)
router.patch("/:id/reject", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.userProfileType !== "compagnie" && req.userRole !== "admin") {
      res.status(403).json({ error: "Accès réservé aux compagnies" });
      return;
    }
    const { notes } = req.body;
    const id = parseInt(req.params.id);
    const [sub] = await db.update(insuranceSubscriptionsTable)
      .set({ statut: "rejeté", notes: notes || null })
      .where(eq(insuranceSubscriptionsTable.id, id))
      .returning();

    await db.update(usersTable).set({ insuranceStatus: "rejected" })
      .where(eq(usersTable.id, sub.userId));

    await db.insert(notificationsTable).values({
      userId: sub.userId,
      type: "souscription",
      title: "Souscription non retenue",
      message: `Votre demande de souscription à ${sub.companyName} n'a pas été retenue.${notes ? ` Motif: ${notes}` : ""}`,
      link: "/tableau-de-bord",
    }).catch(() => {});

    res.json({ ...sub, createdAt: sub.createdAt.toISOString() });
  } catch (err) {
    logger.error({ err }, "Reject subscription error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Supprimer un inscrit (compagnie retire un assuré)
router.delete("/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.userProfileType !== "compagnie" && req.userRole !== "admin") {
      res.status(403).json({ error: "Accès réservé aux compagnies" });
      return;
    }
    const id = parseInt(req.params.id);
    const [sub] = await db.select().from(insuranceSubscriptionsTable)
      .where(eq(insuranceSubscriptionsTable.id, id)).limit(1);
    if (!sub) { res.status(404).json({ error: "Souscription introuvable" }); return; }

    await db.delete(insuranceSubscriptionsTable).where(eq(insuranceSubscriptionsTable.id, id));

    // Réinitialiser le statut assurance de l'utilisateur
    await db.update(usersTable).set({
      insuranceCompanyId: null,
      insuranceCompanyName: null,
      insuranceStatus: "none",
    }).where(eq(usersTable.id, sub.userId));

    await db.insert(notificationsTable).values({
      userId: sub.userId,
      type: "souscription",
      title: "Souscription résiliée",
      message: `Votre souscription à ${sub.companyName} a été résiliée.`,
      link: "/tableau-de-bord",
    }).catch(() => {});

    res.json({ message: "Souscription supprimée" });
  } catch (err) {
    logger.error({ err }, "Delete subscription error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
