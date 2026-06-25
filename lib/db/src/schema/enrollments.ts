import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const formationEnrollmentsTable = pgTable("formation_enrollments", {
  id: serial("id").primaryKey(),
  formationId: integer("formation_id").notNull(),
  userId: integer("user_id").notNull(),
  userName: text("user_name").notNull(),
  userEmail: text("user_email").notNull(),
  motivation: text("motivation"),
  niveauActuel: text("niveau_actuel"),
  experience: text("experience"),
  telephone: text("telephone"),
  statut: text("statut").notNull().default("en_attente"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type FormationEnrollment = typeof formationEnrollmentsTable.$inferSelect;
