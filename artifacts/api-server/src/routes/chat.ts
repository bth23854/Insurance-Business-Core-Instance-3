import { Router, Request, Response } from "express";
import { db, chatRoomsTable, chatMessagesTable, usersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const ALLOWED_ROOM_CREATORS = ["compagnie", "ecole", "journaliste", "admin"];

const router = Router();

router.get("/rooms", async (_req: Request, res: Response) => {
  try {
    const rooms = await db.select().from(chatRoomsTable).where(eq(chatRoomsTable.isPublic, true))
      .orderBy(chatRoomsTable.createdAt);
    res.json(rooms.map(r => ({ ...r, createdAt: r.createdAt.toISOString() })));
  } catch (err) {
    logger.error({ err }, "Get rooms error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.post("/rooms", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const profileType = req.userProfileType || req.userRole || "";
    if (!ALLOWED_ROOM_CREATORS.includes(profileType)) {
      res.status(403).json({ error: "Seuls les compagnies, écoles et journalistes peuvent créer des salons" });
      return;
    }
    const { name, description, isPublic } = req.body;
    if (!name) { res.status(400).json({ error: "Nom requis" }); return; }
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!)).limit(1);
    const [room] = await db.insert(chatRoomsTable).values({
      name, description, isPublic: isPublic !== false,
      creatorId: req.userId!, creatorName: user?.name || "Anonyme",
      creatorProfileType: user?.profileType || "client",
    }).returning();
    res.status(201).json({ ...room, createdAt: room.createdAt.toISOString() });
  } catch (err) {
    logger.error({ err }, "Create room error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.delete("/rooms/:roomId", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const roomId = parseInt(req.params.roomId);
    const [room] = await db.select().from(chatRoomsTable).where(eq(chatRoomsTable.id, roomId)).limit(1);
    if (!room) { res.status(404).json({ error: "Salon introuvable" }); return; }
    if (req.userRole !== "admin" && room.creatorId !== req.userId) {
      res.status(403).json({ error: "Accès refusé" }); return;
    }
    await db.delete(chatMessagesTable).where(eq(chatMessagesTable.roomId, roomId));
    await db.delete(chatRoomsTable).where(eq(chatRoomsTable.id, roomId));
    res.json({ message: "Salon supprimé" });
  } catch (err) {
    logger.error({ err }, "Delete room error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/rooms/:roomId/messages", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const roomId = parseInt(req.params.roomId);
    const limit = parseInt(req.query.limit as string) || 50;
    const after = req.query.after ? parseInt(req.query.after as string) : undefined;
    let query = db.select().from(chatMessagesTable)
      .where(eq(chatMessagesTable.roomId, roomId))
      .orderBy(desc(chatMessagesTable.createdAt))
      .limit(limit);
    const messages = await query;
    res.json(messages.reverse().map(m => ({ ...m, createdAt: m.createdAt.toISOString() })));
  } catch (err) {
    logger.error({ err }, "Get messages error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.post("/rooms/:roomId/messages", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const roomId = parseInt(req.params.roomId);
    const { content } = req.body;
    if (!content?.trim()) { res.status(400).json({ error: "Message requis" }); return; }
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!)).limit(1);
    const [msg] = await db.insert(chatMessagesTable).values({
      roomId, content: content.trim(),
      authorId: req.userId!, authorName: user?.name || "Anonyme",
      authorProfileType: user?.profileType || "client",
    }).returning();
    res.status(201).json({ ...msg, createdAt: msg.createdAt.toISOString() });
  } catch (err) {
    logger.error({ err }, "Send message error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
