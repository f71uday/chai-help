import { cache } from "react";
import { and, desc, eq, isNotNull, isNull, ne, sql } from "drizzle-orm";
import { getPlatformFeePercent } from "@/config/site";
import { getDb, isDatabaseConfigured } from "@/db";
import {
  creators,
  payouts,
  tips,
  type Creator,
  type CreatorSocials,
  type Payout,
} from "@/db/schema";
import { toPublicTip, type PublicTip } from "@/lib/tips-service";

export interface PublicCreator {
  id: string;
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  coverUrl: string | null;
  coverColor: string;
  unitPriceInr: number;
  socials: CreatorSocials;
  isVerified: boolean;
  supportersCount: number;
  totalUnits: number;
}

export interface CreatorLedgerSummary {
  grossInrMinor: number;
  platformFeeInrMinor: number;
  netInrMinor: number;
  paidOutInrMinor: number;
  availableInrMinor: number;
  supportersCount: number;
  totalUnits: number;
  feePercent: number;
}

export interface CreatorDashboardTip extends PublicTip {
  status: "created" | "paid" | "failed";
  platformFeeMinor: number;
  netAmountMinor: number;
  payoutId: string | null;
}

export interface CreatorPayoutRecord {
  id: string;
  creatorId: string;
  amountMinor: number;
  status: "pending" | "paid";
  reference: string | null;
  note: string | null;
  createdAt: string;
  paidAt: string | null;
}

export interface AdminCreatorSummary {
  id: string;
  username: string | null;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  unitPriceInr: number;
  payoutUpi: string | null;
  payoutNotes: string | null;
  createdAt: string;
  supportersCount: number;
  grossInrMinor: number;
  platformFeeInrMinor: number;
  netInrMinor: number;
  paidOutInrMinor: number;
  availableInrMinor: number;
  unpaidTipCount: number;
}

export function computeFeeBreakdown(chargeAmountMinor: number): {
  platformFeeMinor: number;
  netAmountMinor: number;
} {
  const feePercent = getPlatformFeePercent();
  const platformFeeMinor = Math.round((chargeAmountMinor * feePercent) / 100);
  const netAmountMinor = Math.max(0, chargeAmountMinor - platformFeeMinor);
  return { platformFeeMinor, netAmountMinor };
}

function getEffectiveNetMinor(row: {
  amount: number;
  platformFeeMinor: number;
  netAmountMinor: number;
}): number {
  if (row.netAmountMinor > 0) return row.netAmountMinor;
  return Math.max(0, row.amount - row.platformFeeMinor);
}

export function toPayoutRecord(row: Payout): CreatorPayoutRecord {
  return {
    id: row.id,
    creatorId: row.creatorId,
    amountMinor: row.amountMinor,
    status: row.status === "paid" ? "paid" : "pending",
    reference: row.reference ?? null,
    note: row.note ?? null,
    createdAt: row.createdAt.toISOString(),
    paidAt: row.paidAt ? row.paidAt.toISOString() : null,
  };
}

export function toPublicCreator(
  row: Creator,
  stats?: { supportersCount?: number; totalUnits?: number }
): PublicCreator | null {
  if (!row.username) return null;
  return {
    id: row.id,
    username: row.username,
    displayName: row.displayName,
    bio: row.bio?.trim() || null,
    avatarUrl: row.avatarUrl?.trim() || null,
    coverUrl: row.coverUrl?.trim() || null,
    coverColor: row.coverColor || "#D4A373",
    unitPriceInr: row.unitPriceInr || 50,
    socials: row.socials ?? {},
    isVerified: Boolean(row.isVerified),
    supportersCount: stats?.supportersCount ?? 0,
    totalUnits: stats?.totalUnits ?? 0,
  };
}

export async function isUsernameAvailable(
  username: string,
  excludeCreatorId?: string
): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  const normalized = username.trim().toLowerCase();
  const db = getDb();

  const existing = excludeCreatorId
    ? await db
        .select({ id: creators.id })
        .from(creators)
        .where(
          and(
            eq(creators.username, normalized),
            ne(creators.id, excludeCreatorId)
          )
        )
        .limit(1)
    : await db
        .select({ id: creators.id })
        .from(creators)
        .where(eq(creators.username, normalized))
        .limit(1);

  return existing.length === 0;
}

export const getPublicCreatorByUsername = cache(
  async (rawUsername: string): Promise<PublicCreator | null> => {
    if (!isDatabaseConfigured()) return null;
    const username = rawUsername.trim().toLowerCase();
    if (!username) return null;

    const db = getDb();
    const [creator] = await db
      .select()
      .from(creators)
      .where(eq(creators.username, username))
      .limit(1);

    if (!creator || !creator.username) return null;

    const [statsRow] = await db
      .select({
        count: sql<number>`count(*)::int`,
        units: sql<number>`coalesce(sum(${tips.units}), 0)::int`,
      })
      .from(tips)
      .where(
        and(
          eq(tips.creatorId, creator.id),
          eq(tips.status, "paid"),
          eq(tips.isHidden, false)
        )
      );

    return toPublicCreator(creator, {
      supportersCount: statsRow?.count ?? 0,
      totalUnits: statsRow?.units ?? 0,
    });
  }
);

export async function getFeaturedCreators(limit = 6): Promise<PublicCreator[]> {
  if (!isDatabaseConfigured()) return [];

  const db = getDb();
  const rows = await db
    .select()
    .from(creators)
    .where(isNotNull(creators.username))
    .orderBy(desc(creators.createdAt))
    .limit(Math.max(1, Math.min(limit, 24)));

  if (rows.length === 0) return [];

  const counts = await db
    .select({
      creatorId: tips.creatorId,
      count: sql<number>`count(*)::int`,
      units: sql<number>`coalesce(sum(${tips.units}), 0)::int`,
    })
    .from(tips)
    .where(and(eq(tips.status, "paid"), eq(tips.isHidden, false)))
    .groupBy(tips.creatorId);

  const countMap = new Map<string, { supportersCount: number; totalUnits: number }>();
  for (const row of counts) {
    if (row.creatorId) {
      countMap.set(row.creatorId, {
        supportersCount: row.count ?? 0,
        totalUnits: row.units ?? 0,
      });
    }
  }

  return rows
    .map((creator) => toPublicCreator(creator, countMap.get(creator.id)))
    .filter((c): c is PublicCreator => c !== null);
}

export async function getCreatorDashboardData(creatorId: string): Promise<{
  tips: CreatorDashboardTip[];
  payouts: CreatorPayoutRecord[];
  ledger: CreatorLedgerSummary;
}> {
  const feePercent = getPlatformFeePercent();
  const emptyLedger: CreatorLedgerSummary = {
    grossInrMinor: 0,
    platformFeeInrMinor: 0,
    netInrMinor: 0,
    paidOutInrMinor: 0,
    availableInrMinor: 0,
    supportersCount: 0,
    totalUnits: 0,
    feePercent,
  };

  if (!isDatabaseConfigured()) {
    return { tips: [], payouts: [], ledger: emptyLedger };
  }

  const db = getDb();

  const [tipRows, payoutRows] = await Promise.all([
    db
      .select()
      .from(tips)
      .where(and(eq(tips.creatorId, creatorId), eq(tips.status, "paid")))
      .orderBy(desc(tips.paidAt), desc(tips.createdAt))
      .limit(200),
    db
      .select()
      .from(payouts)
      .where(eq(payouts.creatorId, creatorId))
      .orderBy(desc(payouts.createdAt))
      .limit(100),
  ]);

  let grossInrMinor = 0;
  let platformFeeInrMinor = 0;
  let netInrMinor = 0;
  let totalUnits = 0;

  for (const row of tipRows) {
    if (row.currency === "INR") {
      grossInrMinor += row.amount;
      platformFeeInrMinor += row.platformFeeMinor;
      netInrMinor += getEffectiveNetMinor(row);
    }
    if (typeof row.units === "number" && row.units > 0) {
      totalUnits += row.units;
    }
  }

  const paidOutInrMinor = payoutRows.reduce(
    (sum, p) => (p.status === "paid" ? sum + p.amountMinor : sum),
    0
  );

  const availableInrMinor = Math.max(0, netInrMinor - paidOutInrMinor);

  const dashboardTips: CreatorDashboardTip[] = tipRows.map((row) => ({
    ...toPublicTip(row),
    status: row.status === "paid" || row.status === "failed" ? row.status : "created",
    platformFeeMinor: row.platformFeeMinor,
    netAmountMinor: getEffectiveNetMinor(row),
    payoutId: row.payoutId ?? null,
  }));

  return {
    tips: dashboardTips,
    payouts: payoutRows.map(toPayoutRecord),
    ledger: {
      grossInrMinor,
      platformFeeInrMinor,
      netInrMinor,
      paidOutInrMinor,
      availableInrMinor,
      supportersCount: tipRows.length,
      totalUnits,
      feePercent,
    },
  };
}

export async function getAllCreatorsForAdmin(): Promise<{
  creators: AdminCreatorSummary[];
  payouts: Array<CreatorPayoutRecord & { creatorName: string; creatorUsername: string | null }>;
}> {
  if (!isDatabaseConfigured()) {
    return { creators: [], payouts: [] };
  }

  const db = getDb();
  const [creatorRows, paidTips, payoutRows] = await Promise.all([
    db.select().from(creators).orderBy(desc(creators.createdAt)).limit(500),
    db
      .select({
        creatorId: tips.creatorId,
        amount: tips.amount,
        currency: tips.currency,
        platformFeeMinor: tips.platformFeeMinor,
        netAmountMinor: tips.netAmountMinor,
        payoutId: tips.payoutId,
      })
      .from(tips)
      .where(and(eq(tips.status, "paid"), isNotNull(tips.creatorId))),
    db.select().from(payouts).orderBy(desc(payouts.createdAt)).limit(200),
  ]);

  const tipAgg = new Map<
    string,
    {
      supportersCount: number;
      grossInrMinor: number;
      platformFeeInrMinor: number;
      netInrMinor: number;
      unpaidTipCount: number;
    }
  >();

  for (const tip of paidTips) {
    if (!tip.creatorId) continue;
    const current = tipAgg.get(tip.creatorId) ?? {
      supportersCount: 0,
      grossInrMinor: 0,
      platformFeeInrMinor: 0,
      netInrMinor: 0,
      unpaidTipCount: 0,
    };
    current.supportersCount += 1;
    if (tip.currency === "INR") {
      current.grossInrMinor += tip.amount;
      current.platformFeeInrMinor += tip.platformFeeMinor;
      current.netInrMinor += getEffectiveNetMinor(tip);
    }
    if (!tip.payoutId) {
      current.unpaidTipCount += 1;
    }
    tipAgg.set(tip.creatorId, current);
  }

  const paidOutMap = new Map<string, number>();
  for (const p of payoutRows) {
    if (p.status === "paid") {
      paidOutMap.set(p.creatorId, (paidOutMap.get(p.creatorId) ?? 0) + p.amountMinor);
    }
  }

  const creatorById = new Map<string, Creator>();
  for (const c of creatorRows) {
    creatorById.set(c.id, c);
  }

  const summaries: AdminCreatorSummary[] = creatorRows.map((c) => {
    const agg = tipAgg.get(c.id) ?? {
      supportersCount: 0,
      grossInrMinor: 0,
      platformFeeInrMinor: 0,
      netInrMinor: 0,
      unpaidTipCount: 0,
    };
    const paidOutInrMinor = paidOutMap.get(c.id) ?? 0;
    return {
      id: c.id,
      username: c.username ?? null,
      displayName: c.displayName,
      email: c.email,
      avatarUrl: c.avatarUrl ?? null,
      unitPriceInr: c.unitPriceInr,
      payoutUpi: c.payoutUpi ?? null,
      payoutNotes: c.payoutNotes ?? null,
      createdAt: c.createdAt.toISOString(),
      supportersCount: agg.supportersCount,
      grossInrMinor: agg.grossInrMinor,
      platformFeeInrMinor: agg.platformFeeInrMinor,
      netInrMinor: agg.netInrMinor,
      paidOutInrMinor,
      availableInrMinor: Math.max(0, agg.netInrMinor - paidOutInrMinor),
      unpaidTipCount: agg.unpaidTipCount,
    };
  });

  const formattedPayouts = payoutRows.map((p) => {
    const creator = creatorById.get(p.creatorId);
    return {
      ...toPayoutRecord(p),
      creatorName: creator?.displayName || "Creator",
      creatorUsername: creator?.username ?? null,
    };
  });

  return {
    creators: summaries,
    payouts: formattedPayouts,
  };
}

/**
 * Records a payout for a creator and links eligible unpaid INR tips to it.
 */
export async function recordCreatorPayout(input: {
  creatorId: string;
  amountMinor?: number;
  reference?: string | null;
  note?: string | null;
  markPaidImmediately?: boolean;
}): Promise<CreatorPayoutRecord | null> {
  if (!isDatabaseConfigured()) return null;
  const db = getDb();

  const unpaidTips = await db
    .select()
    .from(tips)
    .where(
      and(
        eq(tips.creatorId, input.creatorId),
        eq(tips.status, "paid"),
        eq(tips.currency, "INR"),
        isNull(tips.payoutId)
      )
    );

  const computedBalance = unpaidTips.reduce(
    (sum, t) => sum + getEffectiveNetMinor(t),
    0
  );

  const payoutAmount =
    input.amountMinor && input.amountMinor > 0
      ? input.amountMinor
      : computedBalance;

  if (payoutAmount <= 0) {
    throw new Error("No available balance to pay out for this creator.");
  }

  const isPaid = input.markPaidImmediately !== false;

  const [created] = await db
    .insert(payouts)
    .values({
      creatorId: input.creatorId,
      amountMinor: payoutAmount,
      status: isPaid ? "paid" : "pending",
      reference: input.reference?.trim() || null,
      note: input.note?.trim() || null,
      paidAt: isPaid ? new Date() : null,
    })
    .returning();

  // If paying full available balance, mark those tips as linked to this payout
  if (payoutAmount >= computedBalance && unpaidTips.length > 0) {
    await db
      .update(tips)
      .set({ payoutId: created.id })
      .where(
        and(
          eq(tips.creatorId, input.creatorId),
          eq(tips.status, "paid"),
          eq(tips.currency, "INR"),
          isNull(tips.payoutId)
        )
      );
  }

  return toPayoutRecord(created);
}
