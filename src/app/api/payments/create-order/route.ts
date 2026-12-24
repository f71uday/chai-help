import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { creators, tips } from "@/db/schema";
import { computeFeeBreakdown } from "@/lib/creators-service";
import {
  getPublicRazorpayKey,
  getRazorpayClient,
  isRazorpayConfigured,
  resolveChargeAmount,
} from "@/lib/razorpay";
import { createOrderSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Please check your support details.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  if (!isRazorpayConfigured() || !isDatabaseConfigured()) {
    const missing = [
      !isRazorpayConfigured() ? "Razorpay API keys" : null,
      !isDatabaseConfigured() ? "DATABASE_URL" : null,
    ].filter(Boolean);
    return NextResponse.json(
      {
        error: `Payments aren't configured yet (missing ${missing.join(" and ")}).`,
        code: "NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  const {
    creatorUsername,
    currency,
    amountMajor,
    units,
    supporterName,
    supporterEmail,
    message,
    isPrivate,
  } = parsed.data;

  const db = getDb();
  const [creator] = await db
    .select()
    .from(creators)
    .where(eq(creators.username, creatorUsername))
    .limit(1);

  if (!creator || !creator.username) {
    return NextResponse.json(
      { error: "Creator page not found." },
      { status: 404 }
    );
  }

  // If supporter picked whole units, always derive the INR amount from the creator's saved price server-side
  const serverAmountMajor =
    currency === "INR" && typeof units === "number" && Number.isInteger(units) && units > 0
      ? units * creator.unitPriceInr
      : amountMajor;

  let resolved: ReturnType<typeof resolveChargeAmount>;
  try {
    resolved = resolveChargeAmount(currency, serverAmountMajor);
  } catch (error) {
    console.error("[create-order] Failed to resolve charge amount:", error);
    return NextResponse.json(
      { error: "Unable to calculate the support amount." },
      { status: 400 }
    );
  }

  const { platformFeeMinor, netAmountMinor } = computeFeeBreakdown(
    resolved.chargeAmountMinor
  );

  const receipt = `chai_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`.slice(
    0,
    40
  );

  const normalizedName = supporterName?.trim() || null;
  const normalizedEmail = supporterEmail?.trim() || null;
  const normalizedMessage = message?.trim() || null;
  const normalizedUnits =
    typeof units === "number" && Number.isInteger(units) && units > 0
      ? units
      : null;

  try {
    const razorpay = getRazorpayClient();
    const order = await razorpay.orders.create({
      amount: resolved.chargeAmountMinor,
      currency: resolved.chargeCurrency,
      receipt,
      notes: {
        creatorUsername: creator.username.slice(0, 40),
        purpose: `Support for ${creator.displayName}`.slice(0, 250),
        supporterName: (normalizedName ?? "Someone").slice(0, 80),
        isPrivate: isPrivate ? "true" : "false",
        convertedFromUsd: resolved.convertedFromUsd ? "true" : "false",
        displayCurrency: resolved.displayCurrency,
        displayAmountMinor: String(resolved.displayAmountMinor),
      },
    });

    const [inserted] = await db
      .insert(tips)
      .values({
        creatorId: creator.id,
        razorpayOrderId: order.id,
        amount: resolved.chargeAmountMinor,
        platformFeeMinor,
        netAmountMinor,
        currency: resolved.chargeCurrency,
        displayAmount: resolved.displayAmountMinor,
        displayCurrency: resolved.displayCurrency,
        units: normalizedUnits,
        supporterName: normalizedName,
        supporterEmail: normalizedEmail,
        message: normalizedMessage,
        isPrivate: Boolean(isPrivate),
        isHidden: false,
        status: "created",
      })
      .returning({ id: tips.id });

    return NextResponse.json({
      orderId: order.id,
      amount: resolved.chargeAmountMinor,
      currency: resolved.chargeCurrency,
      displayAmount: resolved.displayAmountMinor,
      displayCurrency: resolved.displayCurrency,
      convertedFromUsd: resolved.convertedFromUsd,
      keyId: getPublicRazorpayKey(),
      tipId: inserted.id,
    });
  } catch (error) {
    console.error("[create-order] Failed to create order:", error);
    return NextResponse.json(
      { error: "Could not initialize payment right now. Please try again." },
      { status: 502 }
    );
  }
}
