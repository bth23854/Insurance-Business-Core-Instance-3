import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

// Devis émis par un utilisateur vers une compagnie
export const quotesTable = pgTable("quotes", {
  id: serial("id").primaryKey(),
  authorId: integer("author_id").notNull(),
  authorName: text("author_name").notNull(),
  authorProfileType: text("author_profile_type").notNull(),
  companyId: integer("company_id").notNull(),
  companyName: text("company_name").notNull(),
  type: text("type").notNull(), // vie | auto | santé | habitation | agricole | responsabilité | voyage
  description: text("description").notNull(),
  montant: text("montant"), // montant estimé (optionnel)
  statut: text("statut").notNull().default("en_attente"), // en_attente | accepté | rejeté
  adminNotes: text("admin_notes"), // commentaire de la compagnie
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertQuoteSchema = createInsertSchema(quotesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertQuote = z.infer<typeof insertQuoteSchema>;
export type Quote = typeof quotesTable.$inferSelect;
