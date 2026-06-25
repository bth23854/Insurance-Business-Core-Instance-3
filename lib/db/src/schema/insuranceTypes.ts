import { pgTable, text, serial, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const insuranceTypesTable = pgTable("insurance_types", {
  id: serial("id").primaryKey(),
  nom: text("nom").notNull(),
  categorie: text("categorie").notNull(),
  description: text("description").notNull(),
  exemples: text("exemples").array().notNull().default([]),
  avantages: text("avantages").array().notNull().default([]),
  obligatoire: boolean("obligatoire").notNull().default(false),
});

export const insertInsuranceTypeSchema = createInsertSchema(insuranceTypesTable).omit({ id: true });
export type InsertInsuranceType = z.infer<typeof insertInsuranceTypeSchema>;
export type InsuranceType = typeof insuranceTypesTable.$inferSelect;
