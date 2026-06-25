import { Router, Response } from "express";
import { db, messagesTable, usersTable } from "@workspace/db";
import { eq, or, and, desc, sql, ne } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

// Liste des conversations (interlocuteurs distincts)
router.get("/conversations", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    // Récupérer tous les messages impliquant l'utilisateur
    const msgs = await db.select().from(messagesTable)
      .where(or(
        eq(messagesTable.fromUserId, userId),
        eq(messagesTable.toUserId, userId)
      ))
      .orderBy(desc(messagesTable.createdAt));

    // Construire la liste des conversations uniques
    const conversationsMap = new Map<number, {
      userId: number; userName: string;
      lastMessage: string; lastDate: string; unread: number;
    }>();

    for (const msg of msgs) {
      const otherId = msg.fromUserId === userId ? msg.toUserId : msg.fromUserId;
      const otherName = msg.fromUserId === userId ? msg.toUserName : msg.fromUserName;

      if (!conversationsMap.has(otherId)) {
        conversationsMap.set(otherId, {
          userId: otherId,
          userName: otherName,
          lastMessage: msg.content.substring(0, 80),
          lastDate: msg.createdAt.toISOString(),
          unread: !msg.isRead && msg.toUserId === userId ? 1 : 0,
        });
      } else if (!msg.isRead && msg.toUserId === userId) {
        conversationsMap.get(otherId)!.unread++;
      }
    }

    res.json(Array.from(conversationsMap.values()));
  } catch (err) {
    logger.error({ err }, "Get conversations error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Messages avec un utilisateur spécifique
router.get("/:userId", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const myId = req.userId!;
    const otherId = parseInt(req.params.userId);

    const msgs = await db.select().from(messagesTable)
      .where(or(
        and(eq(messagesTable.fromUserId, myId), eq(messagesTable.toUserId, otherId)),
        and(eq(messagesTable.fromUserId, otherId), eq(messagesTable.toUserId, myId))
      ))
      .orderBy(messagesTable.createdAt);

    // Marquer comme lus les messages reçus
    await db.update(messagesTable)
      .set({ isRead: true })
      .where(and(
        eq(messagesTable.fromUserId, otherId),
        eq(messagesTable.toUserId, myId),
        eq(messagesTable.isRead, false)
      ));

    res.json(msgs.map(m => ({ ...m, createdAt: m.createdAt.toISOString() })));
  } catch (err) {
    logger.error({ err }, "Get messages error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Envoyer un message
router.post("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { toUserId, content } = req.body;
    if (!toUserId || !content?.trim()) {
      res.status(400).json({ error: "Destinataire et contenu requis" });
      return;
    }
    if (parseInt(toUserId) === req.userId) {
      res.status(400).json({ error: "Vous ne pouvez pas vous envoyer un message à vous-même" });
      return;
    }

    // Récupérer le nom du destinataire
    const [recipient] = await db.select({ name: usersTable.name }).from(usersTable)
      .where(eq(usersTable.id, parseInt(toUserId))).limit(1);
    if (!recipient) { res.status(404).json({ error: "Destinataire introuvable" }); return; }

    const [msg] = await db.insert(messagesTable).values({
      fromUserId: req.userId!,
      fromUserName: req.userName || "Utilisateur",
      toUserId: parseInt(toUserId),
      toUserName: recipient.name,
      content: content.trim(),
      isRead: false,
    }).returning();

    res.status(201).json({ ...msg, createdAt: msg.createdAt.toISOString() });
  } catch (err) {
    logger.error({ err }, "Send message error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Marquer un message comme lu
router.patch("/:id/read", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    await db.update(messagesTable).set({ isRead: true })
      .where(and(eq(messagesTable.id, id), eq(messagesTable.toUserId, req.userId!)));
    res.json({ message: "Marqué comme lu" });
  } catch (err) {
    logger.error({ err }, "Mark message read error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Compter les messages non lus
router.get("/unread/count", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const [{ count }] = await db.select({ count: sql<number>`count(*)` })
      .from(messagesTable)
      .where(and(
        eq(messagesTable.toUserId, req.userId!),
        eq(messagesTable.isRead, false)
      ));
    res.json({ count: Number(count) });
  } catch (err) {
    logger.error({ err }, "Get unread count error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
