import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";

export const newsletterSubscriptionsTable = pgTable("newsletter_subscriptions", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const newsletterEditionsTable = pgTable("newsletter_editions", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  excerpt: text("excerpt"),
  authorId: integer("author_id").notNull(),
  authorName: text("author_name").notNull(),
  authorProfileType: text("author_profile_type").notNull().default("bloggueur"),
  isPublished: boolean("is_published").notNull().default(false),
  isSent: boolean("is_sent").notNull().default(false),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type NewsletterSubscription = typeof newsletterSubscriptionsTable.$inferSelect;
export type NewsletterEdition = typeof newsletterEditionsTable.$inferSelect;
