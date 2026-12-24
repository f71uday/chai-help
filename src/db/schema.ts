import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { SupportedCurrency } from "@/config/site";

export type TipStatus = "created" | "paid" | "failed";
export type PayoutStatus = "pending" | "paid";
export type AvatarSource = "default" | "oauth" | "upload";
export type OAuthProvider = "google" | "github";

export interface CreatorSocials {
  website?: string;
  instagram?: string;
  youtube?: string;
  x?: string;
  github?: string;
}

export const creators = pgTable("creators", {
  id: uuid("id").defaultRandom().primaryKey(),
  // Kept nullable for backwards compatibility; canonical identities live in auth_identities
  googleSub: text("google_sub").unique(),
  email: text("email").notNull(),
  username: text("username").unique(),
  displayName: text("display_name").notNull(),
  bio: text("bio"),
  avatarUrl: text("avatar_url"),
  avatarSource: text("avatar_source")
    .$type<AvatarSource>()
    .notNull()
    .default("default"),
  coverUrl: text("cover_url"),
  coverColor: text("cover_color").notNull().default("#D4A373"),
  // Price per single chai in whole INR rupees
  unitPriceInr: integer("unit_price_inr").notNull().default(50),
  socials: jsonb("socials").$type<CreatorSocials>().notNull().default({}),
  // Optional payout details saved by creator for manual platform payouts
  payoutUpi: text("payout_upi"),
  payoutNotes: text("payout_notes"),
  isVerified: boolean("is_verified").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const authIdentities = pgTable(
  "auth_identities",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    creatorId: uuid("creator_id")
      .notNull()
      .references(() => creators.id, { onDelete: "cascade" }),
    provider: text("provider").$type<OAuthProvider>().notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    email: text("email"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("auth_identities_provider_account_unique").on(
      table.provider,
      table.providerAccountId
    ),
  ]
);

export const payouts = pgTable("payouts", {
  id: uuid("id").defaultRandom().primaryKey(),
  creatorId: uuid("creator_id")
    .notNull()
    .references(() => creators.id, { onDelete: "cascade" }),
  // Amount in smallest currency unit (paise)
  amountMinor: integer("amount_minor").notNull(),
  status: text("status").$type<PayoutStatus>().notNull().default("pending"),
  reference: text("reference"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  paidAt: timestamp("paid_at", { withTimezone: true }),
});

export const tips = pgTable("tips", {
  id: uuid("id").defaultRandom().primaryKey(),
  creatorId: uuid("creator_id").references(() => creators.id, {
    onDelete: "set null",
  }),
  razorpayOrderId: text("razorpay_order_id").notNull().unique(),
  razorpayPaymentId: text("razorpay_payment_id").unique(),
  amount: integer("amount").notNull(),
  platformFeeMinor: integer("platform_fee_minor").notNull().default(0),
  netAmountMinor: integer("net_amount_minor").notNull().default(0),
  payoutId: uuid("payout_id").references(() => payouts.id, {
    onDelete: "set null",
  }),
  currency: text("currency").$type<SupportedCurrency>().notNull(),
  displayAmount: integer("display_amount").notNull(),
  displayCurrency: text("display_currency").$type<SupportedCurrency>().notNull(),
  units: integer("units"),
  supporterName: text("supporter_name"),
  supporterEmail: text("supporter_email"),
  message: text("message"),
  isPrivate: boolean("is_private").notNull().default(false),
  isHidden: boolean("is_hidden").notNull().default(false),
  status: text("status").$type<TipStatus>().notNull().default("created"),
  paymentMethod: text("payment_method"),
  notifiedAt: timestamp("notified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  paidAt: timestamp("paid_at", { withTimezone: true }),
});

export type Creator = typeof creators.$inferSelect;
export type NewCreator = typeof creators.$inferInsert;
export type AuthIdentity = typeof authIdentities.$inferSelect;
export type NewAuthIdentity = typeof authIdentities.$inferInsert;
export type Payout = typeof payouts.$inferSelect;
export type NewPayout = typeof payouts.$inferInsert;
export type Tip = typeof tips.$inferSelect;
export type NewTip = typeof tips.$inferInsert;
