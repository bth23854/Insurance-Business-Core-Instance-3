import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

// Souscriptions aux promotions des compagnies
export const promotionSubscriptionsTable = pgTable("promotion_subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  userName: text("user_name").notNull(),
  userEmail: text("user_email").notNull(),
  promotionId: integer("promotion_id").notNull(),
  promotionTitre: text("promotion_titre").notNull(),
  companyId: integer("company_id").notNull(),
  companyName: text("company_name").notNull(),
  subscribedAt: timestamp("subscribed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertPromotionSubscriptionSchema = createInsertSchema(promotionSubscriptionsTable).omit({ id: true, subscribedAt: true });
export type InsertPromotionSubscription = z.infer<typeof insertPromotionSubscriptionSchema>;
export type PromotionSubscription = typeof promotionSubscriptionsTable.$inferSelect;
