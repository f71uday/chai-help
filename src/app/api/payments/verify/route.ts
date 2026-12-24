import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { notifyNewTip } from "@/lib/notifications";
import {
  getRazorpayClient,
  isRazorpayConfigured,
  verifyCheckoutSignature,
} from "@/lib/razorpay";
import { markTipPaidIdempotent, toPublicTip } from "@/lib/tips-service";
import { verifyPaymentSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = verifyPaymentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid payment verification payload.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  if (!isRazorpayConfigured() || !isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "Payments are not configured yet.", code: "NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
    parsed.data;

  const isValid = verifyCheckoutSignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });

  if (!isValid) {
    return NextResponse.json(
      { error: "Payment signature verification failed." },
      { status: 400 }
    );
  }

  // Best-effort lookup of payment method (e.g. upi, card, netbanking)
  let paymentMethod: string | null = null;
  try {
    const razorpay = getRazorpayClient();
    const payment = await razorpay.payments.fetch(razorpay_payment_id);
    if (payment && typeof payment.method === "string") {
      paymentMethod = payment.method;
    }
  } catch (error) {
    console.warn("[payments/verify] Could not fetch payment method:", error);
  }

  try {
    const { tip, shouldNotify } = await markTipPaidIdempotent({
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      paymentMethod,
    });

    if (!tip) {
      return NextResponse.json(
        { error: "Order record not found." },
        { status: 404 }
      );
    }

    if (shouldNotify) {
      await notifyNewTip(tip);
    }

    return NextResponse.json({
      ok: true,
      tip: toPublicTip(tip),
    });
  } catch (error) {
    console.error("[payments/verify] Failed to finalize tip:", error);
    return NextResponse.json(
      { error: "Failed to verify payment state." },
      { status: 500 }
    );
  }
}
