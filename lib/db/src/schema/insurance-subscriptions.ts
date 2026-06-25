import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

// Souscriptions à une compagnie d'assurance (upgrade assuré)
export const insuranceSubscriptionsTable = pgTable("insurance_subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  userName: text("user_name").notNull(),
  userEmail: text("user_email").notNull(),
  userProfileType: text("user_profile_type").notNull(),
  companyId: integer("company_id").notNull(),
  companyName: text("company_name").notNull(),
  category: text("category").notNull(), // catégorie d'assurance choisie
  statut: text("statut").notNull().default("en_attente"), // en_attente | validé | rejeté
  documents: text("documents"), // JSON array des documents uploadés
  notes: text("notes"), // notes de la compagnie
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertInsuranceSubscriptionSchema = createInsertSchema(insuranceSubscriptionsTable).omit({ id: true, createdAt: true });
export type InsertInsuranceSubscription = z.infer<typeof insertInsuranceSubscriptionSchema>;
export type InsuranceSubscription = typeof insuranceSubscriptionsTable.$inferSelect;
