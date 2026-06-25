import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  role: text("role").notNull().default("user"),
  profileType: text("profile_type").notNull().default("client"),
  bio: text("bio"),
  photo: text("photo"),
  telephone: text("telephone").unique(),
  ville: text("ville"),
  organisation: text("organisation"),
  cniDocument: text("cni_document"),
  isApproved: boolean("is_approved").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  // Affiliation à une compagnie d'assurance (upgrade assuré)
  insuranceCompanyId: integer("insurance_company_id"),
  insuranceCompanyName: text("insurance_company_name"),
  insuranceStatus: text("insurance_status").default("none"), // none | pending | approved | rejected
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({ id: true, createdAt: true });
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
