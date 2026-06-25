import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { logger } from "../lib/logger";

const JWT_SECRET = process.env.SESSION_SECRET || "insurancecore_secret_2026";

// Blacklist JWT en mémoire (token → expiry timestamp)
const tokenBlacklist = new Map<string, number>();

// Nettoyage périodique des tokens expirés
setInterval(() => {
  const now = Date.now();
  for (const [token, expiry] of tokenBlacklist.entries()) {
    if (expiry < now) tokenBlacklist.delete(token);
  }
}, 60000);

export function blacklistToken(token: string) {
  // Expire dans 8 jours (au-delà du JWT expiresIn: 7d)
  tokenBlacklist.set(token, Date.now() + 8 * 24 * 60 * 60 * 1000);
}

export interface AuthRequest extends Request {
  userId?: number;
  userRole?: string;
  userProfileType?: string;
  userName?: string;
  userEmail?: string;
  rawToken?: string;
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Token manquant" });
    return;
  }
  const token = authHeader.split(" ")[1];

  // Vérifier la blacklist
  if (tokenBlacklist.has(token)) {
    res.status(401).json({ error: "Session terminée. Veuillez vous reconnecter." });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      userId: number; role: string; profileType?: string; name?: string; email?: string;
    };
    req.userId = decoded.userId;
    req.userRole = decoded.role;
    req.userProfileType = decoded.profileType || decoded.role;
    req.userName = decoded.name;
    req.userEmail = decoded.email;
    req.rawToken = token;
    next();
  } catch (err) {
    logger.warn({ err }, "Invalid token");
    res.status(401).json({ error: "Token invalide" });
  }
}

export function optionalAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.split(" ")[1];
    if (!tokenBlacklist.has(token)) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET) as {
          userId: number; role: string; profileType?: string; name?: string; email?: string;
        };
        req.userId = decoded.userId;
        req.userRole = decoded.role;
        req.userProfileType = decoded.profileType || decoded.role;
        req.userName = decoded.name;
        req.userEmail = decoded.email;
        req.rawToken = token;
      } catch (_) {}
    }
  }
  next();
}

// Middleware factory pour restriction par rôles
export function requireRole(...roles: string[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.userId) {
      res.status(401).json({ error: "Non authentifié" });
      return;
    }
    const role = req.userRole || req.userProfileType || "";
    if (!roles.includes(role)) {
      res.status(403).json({ error: `Accès réservé aux : ${roles.join(", ")}` });
      return;
    }
    next();
  };
}

export function generateToken(
  userId: number, role: string, profileType?: string, name?: string, email?: string
): string {
  return jwt.sign({ userId, role, profileType, name, email }, JWT_SECRET, { expiresIn: "7d" });
}
