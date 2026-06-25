import { Router, Request, Response } from "express";
import { db, questionsTable, notificationsTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

router.get("/", async (_req: Request, res: Response) => {
  try {
    const rows = await db.select().from(questionsTable)
      .where(eq(questionsTable.isPublic, true))
      .orderBy(questionsTable.createdAt);
    res.json(rows.map(r => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      answeredAt: r.answeredAt ? r.answeredAt.toISOString() : null,
    })));
  } catch (err) {
    logger.error({ err }, "Get questions error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/professional/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(questionsTable)
      .where(eq(questionsTable.professionalId, parseInt(req.params.id)));
    res.json(rows.map(r => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      answeredAt: r.answeredAt ? r.answeredAt.toISOString() : null,
    })));
  } catch (err) {
    logger.error({ err }, "Get professional questions error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.post("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { question, categorie, professionalId } = req.body;
    if (!question) { res.status(400).json({ error: "La question est requise" }); return; }

    let professional = null;
    if (professionalId) {
      [professional] = await db.select().from(usersTable).where(eq(usersTable.id, parseInt(professionalId))).limit(1);
    } else {
      const professionals = await db.select().from(usersTable)
        .where(and(eq(usersTable.profileType, "client"), eq(usersTable.isApproved, true), eq(usersTable.isActive, true)));
      if (professionals.length > 0) {
        professional = professionals[Math.floor(Math.random() * professionals.length)];
      }
    }

    const [q] = await db.insert(questionsTable).values({
      question, authorId: req.userId!, authorName: req.userName!,
      professionalId: professional?.id || null,
      professionalName: professional?.name || null,
      categorie: categorie || "general",
      isPublic: true,
    }).returning();

    if (professional) {
      await db.insert(notificationsTable).values({
        userId: professional.id,
        type: "question",
        title: "Nouvelle question",
        message: `${req.userName} vous a posé une question : "${question.slice(0, 80)}..."`,
        link: `/tableau-de-bord`,
      });
    }

    res.status(201).json({
      ...q,
      createdAt: q.createdAt.toISOString(),
      answeredAt: q.answeredAt ? q.answeredAt.toISOString() : null,
    });
  } catch (err) {
    logger.error({ err }, "Create question error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.patch("/:id/reponse", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const { reponse } = req.body;
    if (!reponse) { res.status(400).json({ error: "La réponse est requise" }); return; }
    const [q] = await db.select().from(questionsTable).where(eq(questionsTable.id, id)).limit(1);
    if (!q) { res.status(404).json({ error: "Question introuvable" }); return; }
    if (q.professionalId !== req.userId && req.userRole !== "admin") {
      res.status(403).json({ error: "Accès refusé" }); return;
    }
    const [updated] = await db.update(questionsTable)
      .set({ reponse, isAnswered: true, answeredAt: new Date() })
      .where(eq(questionsTable.id, id))
      .returning();

    await db.insert(notificationsTable).values({
      userId: q.authorId,
      type: "reponse",
      title: "Votre question a reçu une réponse",
      message: `Un professionnel a répondu à votre question : "${q.question.slice(0, 80)}"`,
      link: `/questions`,
    });

    res.json({ ...updated, createdAt: updated.createdAt.toISOString(), answeredAt: updated.answeredAt ? updated.answeredAt.toISOString() : null });
  } catch (err) {
    logger.error({ err }, "Answer question error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.delete("/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.userRole !== "admin") { res.status(403).json({ error: "Accès refusé" }); return; }
    await db.delete(questionsTable).where(eq(questionsTable.id, parseInt(req.params.id)));
    res.json({ message: "Question supprimée" });
  } catch (err) {
    logger.error({ err }, "Delete question error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
