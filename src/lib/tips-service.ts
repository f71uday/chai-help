import { and, desc, eq, ilike, isNull, ne, or, sql } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { tips, type Tip } from "@/db/schema";

export type CurrencyCode = "INR" | "USD";
export type TipStatus = "created" | "paid" | "failed";

export interface PublicTip {
  id: string;
  razorpayOrderId: string;
  razorpayPaymentId: string | null;
  amount: number;
  currency: CurrencyCode;
  displayAmount: number;
  displayCurrency: CurrencyCode;
  units: number | null;
  supporterName: string | null;
  message: string | null;
  isPrivate: boolean;
  paymentMethod: string | null;
  createdAt: string;
  paidAt: string | null;
}

export interface AdminTip extends PublicTip {
  supporterEmail: string | null;
  isHidden: boolean;
  status: TipStatus;
  notifiedAt: string | null;
}

export interface TipStats {
  totalCount: number;
  totalInrMinor: number;
  totalUsdMinor: number;
  totalUnits: number;
}

export const EMPTY_TIP_STATS: TipStats = {
  totalCount: 0,
  totalInrMinor: 0,
  totalUsdMinor: 0,
  totalUnits: 0,
};

function normalizeCurrency(value: string): CurrencyCode {
  return value === "USD" ? "USD" : "INR";
}

function normalizeStatus(value: string): TipStatus {
  if (value === "paid" || value === "failed") return value;
  return "created";
}

export function toPublicTip(tip: Tip): PublicTip {
  return {
    id: tip.id,
    razorpayOrderId: tip.razorpayOrderId,
    razorpayPaymentId: tip.razorpayPaymentId ?? null,
    amount: tip.amount,
    currency: normalizeCurrency(tip.currency),
    displayAmount: tip.displayAmount,
    displayCurrency: normalizeCurrency(tip.displayCurrency),
    units: tip.units ?? null,
    supporterName: tip.supporterName?.trim() || null,
    // Never expose private note text in public payloads
    message: tip.isPrivate ? null : tip.message?.trim() || null,
    isPrivate: tip.isPrivate,
    paymentMethod: tip.paymentMethod ?? null,
    createdAt: tip.createdAt.toISOString(),
    paidAt: tip.paidAt ? tip.paidAt.toISOString() : null,
  };
}

export function toAdminTip(tip: Tip): AdminTip {
  return {
    id: tip.id,
    razorpayOrderId: tip.razorpayOrderId,
    razorpayPaymentId: tip.razorpayPaymentId ?? null,
    amount: tip.amount,
    currency: normalizeCurrency(tip.currency),
    displayAmount: tip.displayAmount,
    displayCurrency: normalizeCurrency(tip.displayCurrency),
    units: tip.units ?? null,
    supporterName: tip.supporterName?.trim() || null,
    supporterEmail: tip.supporterEmail?.trim() || null,
    message: tip.message?.trim() || null,
    isPrivate: tip.isPrivate,
    isHidden: tip.isHidden,
    status: normalizeStatus(tip.status),
    paymentMethod: tip.paymentMethod ?? null,
    notifiedAt: tip.notifiedAt ? tip.notifiedAt.toISOString() : null,
    createdAt: tip.createdAt.toISOString(),
    paidAt: tip.paidAt ? tip.paidAt.toISOString() : null,
  };
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function computeStats(rows: Array<{ amount: number; currency: string; units: number | null }>): TipStats {
  let totalInrMinor = 0;
  let totalUsdMinor = 0;
  let totalUnits = 0;

  for (const row of rows) {
    if (row.currency === "USD") {
      totalUsdMinor += row.amount;
    } else {
      totalInrMinor += row.amount;
    }
    if (typeof row.units === "number" && row.units > 0) {
      totalUnits += row.units;
    }
  }

  return {
    totalCount: rows.length,
    totalInrMinor,
    totalUsdMinor,
    totalUnits,
  };
}

export async function getPublicTipsAndStats(limit = 50): Promise<{
  tips: PublicTip[];
  stats: TipStats;
}> {
  if (!isDatabaseConfigured()) {
    return { tips: [], stats: { ...EMPTY_TIP_STATS } };
  }

  const db = getDb();
  const visiblePaidCondition = and(eq(tips.status, "paid"), eq(tips.isHidden, false));

  const [visibleRows, statsRows] = await Promise.all([
    db
      .select()
      .from(tips)
      .where(visiblePaidCondition)
      .orderBy(desc(tips.paidAt), desc(tips.createdAt))
      .limit(Math.max(1, Math.min(limit, 200))),
    db
      .select({
        amount: tips.amount,
        currency: tips.currency,
        units: tips.units,
      })
      .from(tips)
      .where(visiblePaidCondition),
  ]);

  return {
    tips: visibleRows.map(toPublicTip),
    stats: computeStats(statsRows),
  };
}

export async function getAdminTipsAndStats(filters?: {
  status?: string | null;
  q?: string | null;
}): Promise<{
  tips: AdminTip[];
  stats: TipStats;
  databaseConfigured: boolean;
}> {
  if (!isDatabaseConfigured()) {
    return {
      tips: [],
      stats: { ...EMPTY_TIP_STATS },
      databaseConfigured: false,
    };
  }

  const db = getDb();
  const conditions = [];

  const statusFilter = filters?.status?.trim().toLowerCase();
  if (statusFilter === "created" || statusFilter === "paid" || statusFilter === "failed") {
    conditions.push(eq(tips.status, statusFilter));
  }

  const query = filters?.q?.trim();
  if (query) {
    const pattern = `%${escapeLikePattern(query)}%`;
    conditions.push(
      or(
        ilike(tips.supporterName, pattern),
        ilike(tips.supporterEmail, pattern),
        ilike(tips.message, pattern),
        ilike(tips.razorpayOrderId, pattern),
        ilike(tips.razorpayPaymentId, pattern)
      )
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, paidStatsRows] = await Promise.all([
    whereClause
      ? db
          .select()
          .from(tips)
          .where(whereClause)
          .orderBy(desc(tips.createdAt))
          .limit(500)
      : db.select().from(tips).orderBy(desc(tips.createdAt)).limit(500),
    db
      .select({
        amount: tips.amount,
        currency: tips.currency,
        units: tips.units,
      })
      .from(tips)
      .where(eq(tips.status, "paid")),
  ]);

  return {
    tips: rows.map(toAdminTip),
    stats: computeStats(paidStatsRows),
    databaseConfigured: true,
  };
}

export async function getAllAdminTipsForExport(): Promise<AdminTip[]> {
  if (!isDatabaseConfigured()) {
    return [];
  }
  const db = getDb();
  const rows = await db.select().from(tips).orderBy(desc(tips.createdAt));
  return rows.map(toAdminTip);
}

export async function markTipPaidIdempotent(input: {
  razorpayOrderId: string;
  razorpayPaymentId?: string | null;
  paymentMethod?: string | null;
}): Promise<{ tip: Tip | null; shouldNotify: boolean }> {
  if (!isDatabaseConfigured()) {
    return { tip: null, shouldNotify: false };
  }

  const db = getDb();

  const [updated] = await db
    .update(tips)
    .set({
      status: "paid",
      paidAt: sql`COALESCE(${tips.paidAt}, NOW())`,
      ...(input.razorpayPaymentId
        ? {
            razorpayPaymentId: sql`COALESCE(${tips.razorpayPaymentId}, ${input.razorpayPaymentId})`,
          }
        : {}),
      ...(input.paymentMethod
        ? {
            paymentMethod: sql`COALESCE(${tips.paymentMethod}, ${input.paymentMethod})`,
          }
        : {}),
    })
    .where(eq(tips.razorpayOrderId, input.razorpayOrderId))
    .returning();

  if (!updated) {
    return { tip: null, shouldNotify: false };
  }

  // Atomically claim notification exactly once across callback + webhook races
  const [claimed] = await db
    .update(tips)
    .set({ notifiedAt: new Date() })
    .where(and(eq(tips.id, updated.id), isNull(tips.notifiedAt)))
    .returning();

  return {
    tip: claimed ?? updated,
    shouldNotify: Boolean(claimed),
  };
}

export async function markTipFailed(
  razorpayOrderId: string,
  razorpayPaymentId?: string | null
): Promise<Tip | null> {
  if (!isDatabaseConfigured()) {
    return null;
  }

  const db = getDb();

  // Never downgrade an already paid tip if a delayed failure event arrives
  const [updated] = await db
    .update(tips)
    .set({
      status: "failed",
      ...(razorpayPaymentId
        ? {
            razorpayPaymentId: sql`COALESCE(${tips.razorpayPaymentId}, ${razorpayPaymentId})`,
          }
        : {}),
    })
    .where(and(eq(tips.razorpayOrderId, razorpayOrderId), ne(tips.status, "paid")))
    .returning();

  return updated ?? null;
}
