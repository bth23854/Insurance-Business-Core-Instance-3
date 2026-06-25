import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";

export const blogPostsTable = pgTable("blog_posts", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  excerpt: text("excerpt"),
  coverImage: text("cover_image"),
  category: text("category").notNull().default("assurance"),
  tags: text("tags"),
  authorId: integer("author_id").notNull(),
  authorName: text("author_name").notNull(),
  authorProfileType: text("author_profile_type").notNull().default("bloggueur"),
  isPublished: boolean("is_published").notNull().default(false),
  views: integer("views").notNull().default(0),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type BlogPost = typeof blogPostsTable.$inferSelect;
