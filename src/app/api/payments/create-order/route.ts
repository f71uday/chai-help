import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { siteConfig } from "@/config/site";
import { getDb, isDatabaseConfigured } from "@/db";
import { tips } from "@/db/schema";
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
        error: "Please check your tip details and try again.",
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
        error: `Payments are not configured yet (missing ${missing.join(" and ")}). Please check your environment variables.`,
        code: "NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  const {
    currency,
    amountMajor,
    units,
    supporterName,
    supporterEmail,
    message,
    isPrivate,
  } = parsed.data;

  // Always compute charge amount server-side — never trust client minor amounts
  let resolved: ReturnType<typeof resolveChargeAmount>;
  try {
    resolved = resolveChargeAmount(currency, amountMajor);
  } catch (error) {
    console.error("[create-order] Failed to resolve charge amount:", error);
    return NextResponse.json(
      { error: "Unable to calculate the tip amount." },
      { status: 400 }
    );
  }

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
        purpose: `Support for ${siteConfig.creatorName}`.slice(0, 250),
        supporterName: (normalizedName ?? "Anonymous").slice(0, 80),
        isPrivate: isPrivate ? "true" : "false",
        convertedFromUsd: resolved.convertedFromUsd ? "true" : "false",
        displayCurrency: resolved.displayCurrency,
        displayAmountMinor: String(resolved.displayAmountMinor),
      },
    });

    const db = getDb();
    const [inserted] = await db
      .insert(tips)
      .values({
        razorpayOrderId: order.id,
        amount: resolved.chargeAmountMinor,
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
