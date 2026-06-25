import { pgTable, text, serial, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const brokersTable = pgTable("brokers", {
  id: serial("id").primaryKey(),
  numero: integer("numero").notNull(),
  societe: text("societe").notNull(),
  bp: text("bp"),
  telephone: text("telephone"),
  localite: text("localite").notNull(),
  responsable: text("responsable"),
});

export const insertBrokerSchema = createInsertSchema(brokersTable).omit({ id: true });
export type InsertBroker = z.infer<typeof insertBrokerSchema>;
export type Broker = typeof brokersTable.$inferSelect;
