import { Router, Request, Response } from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { db, userDocumentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { authenticate, AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const workspaceRoot = process.cwd().includes(path.join("artifacts", "api-server"))
  ? path.resolve(process.cwd(), "../..")
  : process.cwd();

const docsDir = path.resolve(workspaceRoot, "artifacts/api-server/uploads/docs");
if (!fs.existsSync(docsDir)) fs.mkdirSync(docsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, docsDir),
  filename: (_req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ["application/pdf", "image/jpeg", "image/png", "image/jpg"];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Seuls PDF et images sont acceptés"));
  },
});

const router = Router();

router.post("/upload", authenticate, upload.single("document"), async (req: AuthRequest, res: Response) => {
  try {
    const { docType } = req.body;
    if (!docType || !req.file) {
      res.status(400).json({ error: "Type de document et fichier requis" });
      return;
    }
    const fileUrl = `/api/documents/file/${req.file.filename}`;
    const [doc] = await db.insert(userDocumentsTable).values({
      userId: req.userId!,
      docType,
      filename: req.file.filename,
      originalName: req.file.originalname,
      fileUrl,
    }).returning();
    res.status(201).json(doc);
  } catch (err) {
    logger.error({ err }, "Upload document error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/mine", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const docs = await db.select().from(userDocumentsTable).where(eq(userDocumentsTable.userId, req.userId!));
    res.json(docs);
  } catch (err) {
    logger.error({ err }, "Get my docs error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/user/:userId", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    if (req.userRole !== "admin") { res.status(403).json({ error: "Accès refusé" }); return; }
    const docs = await db.select().from(userDocumentsTable).where(eq(userDocumentsTable.userId, parseInt(req.params.userId)));
    res.json(docs);
  } catch (err) {
    logger.error({ err }, "Get user docs error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/file/:filename", (req: Request, res: Response) => {
  const filename = path.basename(req.params.filename);
  const filePath = path.join(docsDir, filename);
  if (!fs.existsSync(filePath)) { res.status(404).json({ error: "Fichier introuvable" }); return; }
  res.sendFile(filePath);
});

export default router;
