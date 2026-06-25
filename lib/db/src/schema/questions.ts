import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";

export const questionsTable = pgTable("questions", {
  id: serial("id").primaryKey(),
  question: text("question").notNull(),
  authorId: integer("author_id").notNull(),
  authorName: text("author_name").notNull(),
  professionalId: integer("professional_id"),
  professionalName: text("professional_name"),
  categorie: text("categorie").notNull().default("general"),
  reponse: text("reponse"),
  isAnswered: boolean("is_answered").notNull().default(false),
  isPublic: boolean("is_public").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  answeredAt: timestamp("answered_at", { withTimezone: true }),
});

export type Question = typeof questionsTable.$inferSelect;
