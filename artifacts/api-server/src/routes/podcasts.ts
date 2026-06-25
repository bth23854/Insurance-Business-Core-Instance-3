import { Router, Request, Response } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { db, podcastsTable, notificationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const workspaceRoot = process.cwd().endsWith(path.join("artifacts", "api-server"))
  ? path.resolve(process.cwd(), "../..")
  : process.cwd();

const uploadsDir = path.resolve(workspaceRoot, "artifacts/api-server/uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("audio/")) cb(null, true);
    else cb(new Error("Seuls les fichiers audio sont acceptés"));
  },
});

const router = Router();

router.get("/", async (_req: Request, res: Response) => {
  try {
    const rows = await db.select().from(podcastsTable).orderBy(podcastsTable.createdAt);
    res.json(rows.map(r => ({ ...r, createdAt: r.createdAt.toISOString() })));
  } catch (err) {
    logger.error({ err }, "Get podcasts error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.post("/", authenticate, upload.single("audio"), async (req: AuthRequest, res: Response) => {
  try {
    if (req.userRole !== "admin" && req.userProfileType !== "journaliste") {
      res.status(403).json({ error: "Seuls les journalistes peuvent publier des podcasts" });
      return;
    }
    const { title, description, author, duration } = req.body;
    if (!title || !author || !req.file) {
      res.status(400).json({ error: "Champs requis: title, author, audio" });
      return;
    }
    const audioUrl = `/api/podcasts/audio/${req.file.filename}`;
    const [podcast] = await db.insert(podcastsTable).values({
      title, description: description || null, author,
      authorId: req.userId || null, duration: duration || null, audioUrl,
    }).returning();
    res.status(201).json({ ...podcast, createdAt: podcast.createdAt.toISOString() });
  } catch (err) {
    logger.error({ err }, "Create podcast error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/audio/:filename", (req: Request, res: Response) => {
  const safeName = path.basename(req.params.filename);
  const filePath = path.join(uploadsDir, safeName);
  if (!fs.existsSync(filePath)) { res.status(404).json({ error: "Fichier audio introuvable" }); return; }
  res.sendFile(filePath);
});

router.delete("/:id", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    const [podcast] = await db.select().from(podcastsTable).where(eq(podcastsTable.id, id)).limit(1);
    if (!podcast) { res.status(404).json({ error: "Podcast introuvable" }); return; }
    const isOwner = podcast.authorId === req.userId;
    const isAdmin = req.userRole === "admin";
    const isJournaliste = req.userProfileType === "journaliste";
    if (!isAdmin && !(isJournaliste && isOwner)) {
      res.status(403).json({ error: "Accès refusé" });
      return;
    }
    const filename = podcast.audioUrl.split("/").pop();
    if (filename) {
      const filePath = path.join(uploadsDir, filename);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    await db.delete(podcastsTable).where(eq(podcastsTable.id, id));
    res.json({ message: "Podcast supprimé" });
  } catch (err) {
    logger.error({ err }, "Delete podcast error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

export default router;
