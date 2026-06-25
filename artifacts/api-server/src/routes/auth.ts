import { Router, Request, Response } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";
import { authenticate, generateToken, AuthRequest } from "../middlewares/auth";
import { logger } from "../lib/logger";

const router = Router();

// Profils valides (participant reste en DB pour compatibilité, professionnel est l'alias affiché)
const VALID_PROFILES = ["client", "participant", "professionnel", "bloggueur", "journaliste", "ecole", "compagnie"];

// Validation téléphone camerounais : +237 ou 237 suivi de 6 ou 2 puis 8 chiffres
const CAMEROON_PHONE_REGEX = /^(\+237|237)?[62][0-9]{8}$/;

function validatePhone(phone: string | undefined | null): boolean {
  if (!phone) return true; // optionnel
  const cleaned = phone.replace(/[\s\-\.]/g, "");
  return CAMEROON_PHONE_REGEX.test(cleaned);
}

router.post("/register", async (req: Request, res: Response) => {
  try {
    const { email, password, name, profileType, telephone, ville, organisation, categorieAssurance } = req.body;
    if (!email || !password || !name) {
      res.status(400).json({ error: "Champs requis: email, password, name" });
      return;
    }

    // Validation téléphone camerounais
    if (telephone && !validatePhone(telephone)) {
      res.status(400).json({ error: "Numéro de téléphone invalide. Format camerounais requis (ex: +237 6XX XXX XXX ou +237 2XX XXX XXX)" });
      return;
    }

    // Profil: remapper professionnel → participant en DB (rétrocompat)
    let profile = VALID_PROFILES.includes(profileType) ? profileType : "client";
    if (profile === "professionnel") profile = "participant";

    // Vérification unicité email
    const existingEmail = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (existingEmail.length > 0) {
      res.status(400).json({ error: "Cet email est déjà utilisé" });
      return;
    }

    // Vérification unicité téléphone
    if (telephone) {
      const cleaned = telephone.replace(/[\s\-\.]/g, "");
      const existingPhone = await db.select({ id: usersTable.id }).from(usersTable).where(eq(usersTable.telephone, cleaned)).limit(1);
      if (existingPhone.length > 0) {
        res.status(400).json({ error: "Ce numéro de téléphone est déjà associé à un compte" });
        return;
      }
    }

    const hashed = await bcrypt.hash(password, 10);
    const cleanPhone = telephone ? telephone.replace(/[\s\-\.]/g, "") : null;

    const [user] = await db.insert(usersTable).values({
      email,
      password: hashed,
      name,
      role: "user",
      profileType: profile,
      telephone: cleanPhone,
      ville: ville || null,
      organisation: organisation || null,
      isApproved: ["client", "participant"].includes(profile),
    }).returning();

    const displayRole = profile === "participant" ? "professionnel" : profile;
    const token = generateToken(user.id, displayRole, profile, user.name, user.email);
    res.status(201).json({
      token,
      user: {
        id: user.id, email: user.email, name: user.name,
        role: displayRole, profileType: profile,
        isApproved: user.isApproved,
        createdAt: user.createdAt.toISOString(),
      },
    });
  } catch (err) {
    logger.error({ err }, "Register error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: "Email et mot de passe requis" });
      return;
    }
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (!user) { res.status(401).json({ error: "Identifiants invalides" }); return; }
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) { res.status(401).json({ error: "Identifiants invalides" }); return; }
    if (!user.isActive) {
      res.status(403).json({ error: "Compte bloqué. Contactez l'administrateur." });
      return;
    }

    const role = user.role === "admin" ? "admin"
      : user.profileType === "participant" ? "professionnel"
      : user.profileType;

    const token = generateToken(user.id, role, user.profileType, user.name, user.email);
    res.json({
      token,
      user: {
        id: user.id, email: user.email, name: user.name, role,
        profileType: user.profileType, bio: user.bio, photo: user.photo,
        telephone: user.telephone, ville: user.ville, organisation: user.organisation,
        isApproved: user.isApproved,
        insuranceCompanyId: user.insuranceCompanyId,
        insuranceCompanyName: user.insuranceCompanyName,
        insuranceStatus: user.insuranceStatus,
        createdAt: user.createdAt.toISOString(),
      },
    });
  } catch (err) {
    logger.error({ err }, "Login error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.get("/me", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!)).limit(1);
    if (!user) { res.status(401).json({ error: "Utilisateur introuvable" }); return; }

    const role = user.role === "admin" ? "admin"
      : user.profileType === "participant" ? "professionnel"
      : user.profileType;

    res.json({
      id: user.id, email: user.email, name: user.name, role,
      profileType: user.profileType, bio: user.bio, photo: user.photo,
      telephone: user.telephone, ville: user.ville, organisation: user.organisation,
      isApproved: user.isApproved,
      insuranceCompanyId: user.insuranceCompanyId,
      insuranceCompanyName: user.insuranceCompanyName,
      insuranceStatus: user.insuranceStatus,
      createdAt: user.createdAt.toISOString(),
    });
  } catch (err) {
    logger.error({ err }, "GetMe error");
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.post("/logout", authenticate, (req: AuthRequest, res: Response) => {
  // La blacklist du token est gérée côté middleware si besoin
  res.json({ message: "Déconnecté avec succès" });
});

export default router;
