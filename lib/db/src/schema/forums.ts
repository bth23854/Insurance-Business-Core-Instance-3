import { pgTable, text, serial, integer, timestamp, boolean } from "drizzle-orm/pg-core";

export const forumTopicsTable = pgTable("forum_topics", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  category: text("category").notNull().default("general"),
  authorId: integer("author_id").notNull(),
  authorName: text("author_name").notNull(),
  authorProfileType: text("author_profile_type").notNull().default("client"),
  isPinned: boolean("is_pinned").notNull().default(false),
  isClosed: boolean("is_closed").notNull().default(false),
  views: integer("views").notNull().default(0),
  repliesCount: integer("replies_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const forumPostsTable = pgTable("forum_posts", {
  id: serial("id").primaryKey(),
  topicId: integer("topic_id").notNull(),
  content: text("content").notNull(),
  authorId: integer("author_id").notNull(),
  authorName: text("author_name").notNull(),
  isAnswer: boolean("is_answer").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ForumTopic = typeof forumTopicsTable.$inferSelect;
export type ForumPost = typeof forumPostsTable.$inferSelect;
