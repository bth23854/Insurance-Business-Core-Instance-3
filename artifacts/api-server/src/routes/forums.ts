import { Router, Request, Response } from "express";
import { db, forumTopicsTable, forumPostsTable, usersTable, notificationsTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const ALLOWED_CREATOR_TYPES = ["compagnie", "ecole", "journaliste", "bloggueur", "admin"];

const router = Router();

router.get("/", async (req: Request, res: Response) => {
  try {
    const category = req.query.category as string | undefined;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const offset = (page - 1) * limit;

    if (category) {
      const rows = await db.select().from(forumTopicsTable).where(eq(forumTopicsTable.category, category)).orderBy(desc(forumTopicsTable.isPinned), desc(forumTopicsTable.updatedAt)).limit(limit).offset(offset);
      const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(forumTopicsTable).where(eq(forumTopicsTable.category, category));
      res.json({ data: rows.map(r => ({ ...r, createdAt: r.createdAt.toISOString(), updatedAt: r.updatedAt.toISOString() })), total: Number(count), page, limit });
      return;
    }
    const rows = await db.select().from(forumTopicsTable).orderBy(desc(forumTopicsTable.isPinned), desc(forumTopicsTable.updatedAt)).limit(limit).offset(offset);
    const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(forumTopicsTable);
    res.json({ data: rows.map(r => ({ ...r, createdAt: r.createdAt.toISOString(), updatedAt: r.updatedAt.toISOString() })), total: Number(count), page, limit });
  } catch (err) {
    logger.error({ err }, "Get topics error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.post("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const profileType = req.userProfileType || req.userRole || "";
    if (!ALLOWED_CREATOR_TYPES.includes(profileType)) {
      res.status(403).json({ error: "Seuls les compagnies, écoles, journalistes et blogueurs peuvent créer des forums" });
      return;
    }
    const { title, content, category } = req.body;
    if (!title || !content) { res.status(400).json({ error: "Titre et contenu requis" }); return; }
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!)).limit(1);
    const [topic] = await db.insert(forumTopicsTable).values({
      title, content, category: category || "general",
      authorId: req.userId!, authorName: user?.name || "Anonyme",
      authorProfileType: user?.profileType || "client",
    }).returning();
    res.status(201).json({ ...topic, createdAt: topic.createdAt.toISOString(), updatedAt: topic.updatedAt.toISOString() });
  } catch (err) {
    logger.error({ err }, "Create topic error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const [topic] = await db.select().from(forumTopicsTable).where(eq(forumTopicsTable.id, id)).limit(1);
    if (!topic) { res.status(404).json({ error: "Sujet introuvable" }); return; }
    await db.update(forumTopicsTable).set({ views: topic.views + 1 }).where(eq(forumTopicsTable.id, id));
    const posts = await db.select().from(forumPostsTable).where(eq(forumPostsTable.topicId, id)).orderBy(forumPostsTable.createdAt);
    res.json({
      topic: { ...topic, views: topic.views + 1, createdAt: topic.createdAt.toISOString(), updatedAt: topic.updatedAt.toISOString() },
      posts: posts.map(p => ({ ...p, createdAt: p.createdAt.toISOString() }))
    });
  } catch (err) {
    logger.error({ err }, "Get topic error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.delete("/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const [topic] = await db.select().from(forumTopicsTable).where(eq(forumTopicsTable.id, id)).limit(1);
    if (!topic) { res.status(404).json({ error: "Sujet introuvable" }); return; }
    if (req.userRole !== "admin" && topic.authorId !== req.userId) {
      res.status(403).json({ error: "Accès refusé" }); return;
    }
    await db.delete(forumPostsTable).where(eq(forumPostsTable.topicId, id));
    await db.delete(forumTopicsTable).where(eq(forumTopicsTable.id, id));
    res.json({ message: "Forum supprimé" });
  } catch (err) {
    logger.error({ err }, "Delete topic error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.post("/:id/posts", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const topicId = parseInt(req.params.id);
    const { content } = req.body;
    if (!content) { res.status(400).json({ error: "Contenu requis" }); return; }
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!)).limit(1);
    const [post] = await db.insert(forumPostsTable).values({
      topicId, content, authorId: req.userId!, authorName: user?.name || "Anonyme",
    }).returning();
    await db.update(forumTopicsTable).set({
      repliesCount: sql`${forumTopicsTable.repliesCount} + 1`,
      updatedAt: new Date(),
    }).where(eq(forumTopicsTable.id, topicId));

    const [topic] = await db.select().from(forumTopicsTable).where(eq(forumTopicsTable.id, topicId)).limit(1);
    if (topic && topic.authorId !== req.userId) {
      await db.insert(notificationsTable).values({
        userId: topic.authorId,
        type: "forum_reply",
        title: "Nouvelle réponse dans votre forum",
        message: `${user?.name} a répondu à "${topic.title.slice(0, 60)}"`,
        link: `/forums/${topicId}`,
      });
    }
    res.status(201).json({ ...post, createdAt: post.createdAt.toISOString() });
  } catch (err) {
    logger.error({ err }, "Create post error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.delete("/:id/posts/:postId", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const postId = parseInt(req.params.postId);
    const [post] = await db.select().from(forumPostsTable).where(eq(forumPostsTable.id, postId)).limit(1);
    if (!post) { res.status(404).json({ error: "Réponse introuvable" }); return; }
    if (req.userRole !== "admin" && post.authorId !== req.userId) {
      res.status(403).json({ error: "Accès refusé" }); return;
    }
    await db.delete(forumPostsTable).where(eq(forumPostsTable.id, postId));
    await db.update(forumTopicsTable).set({
      repliesCount: sql`GREATEST(${forumTopicsTable.repliesCount} - 1, 0)`,
    }).where(eq(forumTopicsTable.id, post.topicId));
    res.json({ message: "Réponse supprimée" });
  } catch (err) {
    logger.error({ err }, "Delete post error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
