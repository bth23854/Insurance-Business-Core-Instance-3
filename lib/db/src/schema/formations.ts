import { pgTable, text, serial, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const formationsTable = pgTable("formations", {
  id: serial("id").primaryKey(),
  titre: text("titre").notNull(),
  description: text("description").notNull(),
  diplome: text("diplome").notNull(),
  duree: text("duree").notNull(),
  etablissement: text("etablissement").notNull(),
  schoolUserId: integer("school_user_id"),
  niveau: text("niveau").notNull(),
  debouches: text("debouches").array().notNull().default([]),
  programme: text("programme").array().notNull().default([]),
  prix: text("prix"),
  places: integer("places"),
});

export const insertFormationSchema = createInsertSchema(formationsTable).omit({ id: true });
export type InsertFormation = z.infer<typeof insertFormationSchema>;
export type Formation = typeof formationsTable.$inferSelect;
