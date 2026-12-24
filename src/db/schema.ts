import {
  boolean,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import type { SupportedCurrency } from "@/config/site";

export type TipStatus = "created" | "paid" | "failed";

export const tips = pgTable("tips", {
  id: uuid("id").defaultRandom().primaryKey(),
  razorpayOrderId: text("razorpay_order_id").notNull().unique(),
  razorpayPaymentId: text("razorpay_payment_id").unique(),
  // Charged amount in smallest unit (paise for INR, cents for USD)
  amount: integer("amount").notNull(),
  // Actual Razorpay order currency
  currency: text("currency").$type<SupportedCurrency>().notNull(),
  // Amount selected by the supporter in smallest unit of displayCurrency
  displayAmount: integer("display_amount").notNull(),
  displayCurrency: text("display_currency").$type<SupportedCurrency>().notNull(),
  // Optional unit count (null for custom amounts)
  units: integer("units"),
  supporterName: text("supporter_name"),
  supporterEmail: text("supporter_email"),
  message: text("message"),
  isPrivate: boolean("is_private").notNull().default(false),
  isHidden: boolean("is_hidden").notNull().default(false),
  status: text("status").$type<TipStatus>().notNull().default("created"),
  paymentMethod: text("payment_method"),
  // Timestamp set atomically so notifications fire exactly once per tip
  notifiedAt: timestamp("notified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  paidAt: timestamp("paid_at", { withTimezone: true }),
});

export type Tip = typeof tips.$inferSelect;
export type NewTip = typeof tips.$inferInsert;
