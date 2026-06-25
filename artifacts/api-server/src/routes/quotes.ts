import { Router, Response } from "express";
import { db, quotesTable, notificationsTable, usersTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

const ASSURANCE_TYPES = ["vie", "auto", "santé", "habitation", "agricole", "responsabilité_civile", "voyage", "scolaire", "autre"];

// Mes devis (auteur connecté)
router.get("/mes-devis", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(quotesTable)
      .where(eq(quotesTable.authorId, req.userId!))
      .orderBy(desc(quotesTable.createdAt));
    res.json(rows.map(r => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })));
  } catch (err) {
    logger.error({ err }, "Get my quotes error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Devis reçus par une compagnie
router.get("/compagnie", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.userProfileType !== "compagnie" && req.userRole !== "admin") {
      res.status(403).json({ error: "Accès réservé aux compagnies" });
      return;
    }
    // Récupérer les devis adressés à cette compagnie (companyId = userId de la compagnie)
    const rows = await db.select().from(quotesTable)
      .where(eq(quotesTable.companyId, req.userId!))
      .orderBy(desc(quotesTable.createdAt));
    res.json(rows.map(r => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })));
  } catch (err) {
    logger.error({ err }, "Get company quotes error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Tous les devis (admin uniquement)
router.get("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.userRole !== "admin") { res.status(403).json({ error: "Accès refusé" }); return; }
    const rows = await db.select().from(quotesTable).orderBy(desc(quotesTable.createdAt));
    res.json(rows.map(r => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })));
  } catch (err) {
    logger.error({ err }, "Get all quotes error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Créer un devis
router.post("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { companyId, companyName, type, description, montant } = req.body;
    if (!companyId || !companyName || !type || !description) {
      res.status(400).json({ error: "Champs requis: companyId, companyName, type, description" });
      return;
    }
    if (!ASSURANCE_TYPES.includes(type)) {
      res.status(400).json({ error: "Type d'assurance invalide" });
      return;
    }
    const [quote] = await db.insert(quotesTable).values({
      authorId: req.userId!,
      authorName: req.userName || "Utilisateur",
      authorProfileType: req.userProfileType || "client",
      companyId: parseInt(companyId),
      companyName,
      type,
      description,
      montant: montant || null,
      statut: "en_attente",
    }).returning();

    // Notifier la compagnie
    await db.insert(notificationsTable).values({
      userId: parseInt(companyId),
      type: "devis",
      title: "Nouveau devis reçu",
      message: `${req.userName} vous a envoyé un devis pour une assurance ${type}.`,
      link: "/tableau-de-bord",
    }).catch(() => {});

    res.status(201).json({
      ...quote,
      createdAt: quote.createdAt.toISOString(),
      updatedAt: quote.updatedAt.toISOString(),
    });
  } catch (err) {
    logger.error({ err }, "Create quote error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Accepter un devis (compagnie)
router.patch("/:id/accept", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.userProfileType !== "compagnie" && req.userRole !== "admin") {
      res.status(403).json({ error: "Accès réservé aux compagnies" });
      return;
    }
    const { adminNotes } = req.body;
    const id = parseInt(req.params.id);
    const [quote] = await db.update(quotesTable)
      .set({ statut: "accepté", adminNotes: adminNotes || null, updatedAt: new Date() })
      .where(eq(quotesTable.id, id))
      .returning();

    // Notifier l'auteur
    await db.insert(notificationsTable).values({
      userId: quote.authorId,
      type: "devis",
      title: "Devis accepté !",
      message: `Votre devis d'assurance ${quote.type} a été accepté par ${quote.companyName}.`,
      link: "/tableau-de-bord",
    }).catch(() => {});

    res.json({ ...quote, createdAt: quote.createdAt.toISOString(), updatedAt: quote.updatedAt.toISOString() });
  } catch (err) {
    logger.error({ err }, "Accept quote error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Rejeter un devis (compagnie)
router.patch("/:id/reject", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.userProfileType !== "compagnie" && req.userRole !== "admin") {
      res.status(403).json({ error: "Accès réservé aux compagnies" });
      return;
    }
    const { adminNotes } = req.body;
    const id = parseInt(req.params.id);
    const [quote] = await db.update(quotesTable)
      .set({ statut: "rejeté", adminNotes: adminNotes || null, updatedAt: new Date() })
      .where(eq(quotesTable.id, id))
      .returning();

    await db.insert(notificationsTable).values({
      userId: quote.authorId,
      type: "devis",
      title: "Devis non retenu",
      message: `Votre devis d'assurance ${quote.type} n'a pas été retenu par ${quote.companyName}.${adminNotes ? ` Motif: ${adminNotes}` : ""}`,
      link: "/tableau-de-bord",
    }).catch(() => {});

    res.json({ ...quote, createdAt: quote.createdAt.toISOString(), updatedAt: quote.updatedAt.toISOString() });
  } catch (err) {
    logger.error({ err }, "Reject quote error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Supprimer son devis
router.delete("/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const [quote] = await db.select().from(quotesTable).where(eq(quotesTable.id, id)).limit(1);
    if (!quote) { res.status(404).json({ error: "Devis introuvable" }); return; }
    if (quote.authorId !== req.userId && req.userRole !== "admin") {
      res.status(403).json({ error: "Vous ne pouvez supprimer que vos propres devis" });
      return;
    }
    await db.delete(quotesTable).where(eq(quotesTable.id, id));
    res.json({ message: "Devis supprimé" });
  } catch (err) {
    logger.error({ err }, "Delete quote error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
