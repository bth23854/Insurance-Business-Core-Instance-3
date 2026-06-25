import { Router, Request, Response } from "express";
import { db, blogPostsTable, usersTable } from "@workspace/db";
import { eq, desc, ilike, or, sql } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

router.get("/", async (req: Request, res: Response) => {
  try {
    const search = req.query.search as string | undefined;
    const category = req.query.category as string | undefined;
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 12;
    const offset = (page - 1) * limit;

    let rows, total = 0;
    let baseQuery = db.select().from(blogPostsTable).where(eq(blogPostsTable.isPublished, true));

    if (search) {
      const s = `%${search}%`;
      rows = await db.select().from(blogPostsTable)
        .where(or(ilike(blogPostsTable.title, s), ilike(blogPostsTable.content, s))!)
        .orderBy(desc(blogPostsTable.publishedAt)).limit(limit).offset(offset);
      const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(blogPostsTable).where(or(ilike(blogPostsTable.title, s), ilike(blogPostsTable.content, s)));
      total = Number(count);
    } else if (category) {
      rows = await db.select().from(blogPostsTable)
        .where(eq(blogPostsTable.category, category))
        .orderBy(desc(blogPostsTable.publishedAt)).limit(limit).offset(offset);
      const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(blogPostsTable).where(eq(blogPostsTable.category, category));
      total = Number(count);
    } else {
      rows = await baseQuery.orderBy(desc(blogPostsTable.publishedAt)).limit(limit).offset(offset);
      const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(blogPostsTable).where(eq(blogPostsTable.isPublished, true));
      total = Number(count);
    }

    res.json({ data: rows, total, page, limit });
  } catch (err) {
    logger.error({ err }, "Get blog posts error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.post("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!["admin", "bloggueur", "journaliste"].includes(req.userRole || "")) {
      res.status(403).json({ error: "Accès refusé" }); return;
    }
    const { title, content, excerpt, category, tags, coverImage } = req.body;
    if (!title || !content) { res.status(400).json({ error: "Titre et contenu requis" }); return; }
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!)).limit(1);
    const [post] = await db.insert(blogPostsTable).values({
      title, content, excerpt, category: category || "assurance",
      tags, coverImage,
      authorId: req.userId!,
      authorName: user?.name || "Rédacteur",
      authorProfileType: user?.profileType || "bloggueur",
    }).returning();
    res.status(201).json(post);
  } catch (err) {
    logger.error({ err }, "Create blog post error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/my", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const posts = await db.select().from(blogPostsTable)
      .where(eq(blogPostsTable.authorId, req.userId!))
      .orderBy(desc(blogPostsTable.createdAt));
    res.json(posts);
  } catch (err) {
    logger.error({ err }, "Get my posts error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const [post] = await db.select().from(blogPostsTable).where(eq(blogPostsTable.id, id)).limit(1);
    if (!post) { res.status(404).json({ error: "Article introuvable" }); return; }
    await db.update(blogPostsTable).set({ views: post.views + 1 }).where(eq(blogPostsTable.id, id));
    res.json({ ...post, views: post.views + 1 });
  } catch (err) {
    logger.error({ err }, "Get blog post error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.patch("/:id/publish", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (!["admin", "bloggueur", "journaliste"].includes(req.userRole || "")) {
      res.status(403).json({ error: "Accès refusé" }); return;
    }
    const id = parseInt(req.params.id);
    const [post] = await db.update(blogPostsTable).set({ isPublished: true, publishedAt: new Date() }).where(eq(blogPostsTable.id, id)).returning();
    res.json(post);
  } catch (err) {
    logger.error({ err }, "Publish post error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.delete("/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const [post] = await db.select().from(blogPostsTable).where(eq(blogPostsTable.id, id)).limit(1);
    if (!post) { res.status(404).json({ error: "Article introuvable" }); return; }
    if (post.authorId !== req.userId && req.userRole !== "admin") {
      res.status(403).json({ error: "Accès refusé" }); return;
    }
    await db.delete(blogPostsTable).where(eq(blogPostsTable.id, id));
    res.json({ message: "Article supprimé" });
  } catch (err) {
    logger.error({ err }, "Delete post error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
