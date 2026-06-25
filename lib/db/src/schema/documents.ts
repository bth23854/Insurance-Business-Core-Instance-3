import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const userDocumentsTable = pgTable("user_documents", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  docType: text("doc_type").notNull(),
  filename: text("filename").notNull(),
  originalName: text("original_name").notNull(),
  fileUrl: text("file_url").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type UserDocument = typeof userDocumentsTable.$inferSelect;
