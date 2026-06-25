import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const promotionsTable = pgTable("promotions", {
  id: serial("id").primaryKey(),
  titre: text("titre").notNull(),
  description: text("description").notNull(),
  codePromo: text("code_promo").notNull().unique(),
  reduction: text("reduction").notNull(),
  dateDebut: timestamp("date_debut", { withTimezone: true }).notNull(),
  dateExpiration: timestamp("date_expiration", { withTimezone: true }).notNull(),
  compagnieId: integer("compagnie_id").notNull(),
  compagnieNom: text("compagnie_nom").notNull(),
  categorieAssurance: text("categorie_assurance").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPromotionSchema = createInsertSchema(promotionsTable).omit({ id: true, createdAt: true });
export type InsertPromotion = z.infer<typeof insertPromotionSchema>;
export type Promotion = typeof promotionsTable.$inferSelect;
