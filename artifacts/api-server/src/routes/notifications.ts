import { Router, Response } from "express";
import { db, notificationsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

router.get("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(notificationsTable)
      .where(eq(notificationsTable.userId, req.userId!))
      .orderBy(notificationsTable.createdAt);
    res.json(rows.map(r => ({ ...r, createdAt: r.createdAt.toISOString() })));
  } catch (err) {
    logger.error({ err }, "Get notifications error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/unread-count", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(notificationsTable)
      .where(and(eq(notificationsTable.userId, req.userId!), eq(notificationsTable.isRead, false)));
    res.json({ count: rows.length });
  } catch (err) {
    logger.error({ err }, "Get unread count error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.patch("/:id/read", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    await db.update(notificationsTable)
      .set({ isRead: true })
      .where(and(eq(notificationsTable.id, parseInt(req.params.id)), eq(notificationsTable.userId, req.userId!)));
    res.json({ message: "Marquée comme lue" });
  } catch (err) {
    logger.error({ err }, "Mark notification read error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.patch("/read-all", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    await db.update(notificationsTable)
      .set({ isRead: true })
      .where(and(eq(notificationsTable.userId, req.userId!), eq(notificationsTable.isRead, false)));
    res.json({ message: "Toutes marquées comme lues" });
  } catch (err) {
    logger.error({ err }, "Mark all read error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.delete("/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    await db.delete(notificationsTable)
      .where(and(eq(notificationsTable.id, parseInt(req.params.id)), eq(notificationsTable.userId, req.userId!)));
    res.json({ message: "Notification supprimée" });
  } catch (err) {
    logger.error({ err }, "Delete notification error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
