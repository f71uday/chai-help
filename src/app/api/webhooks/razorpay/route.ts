import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { notifyNewTip } from "@/lib/notifications";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { markTipFailed, markTipPaidIdempotent } from "@/lib/tips-service";

export const dynamic = "force-dynamic";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        method?: string;
      };
    };
    order?: {
      entity?: {
        id?: string;
      };
    };
  };
}

export async function POST(request: Request) {
  // MUST read raw body BEFORE any JSON parsing for HMAC signature verification
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let eventPayload: RazorpayWebhookPayload;
  try {
    eventPayload = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!isDatabaseConfigured()) {
    // Signature was valid, acknowledge cleanly without throwing
    console.warn("[webhooks/razorpay] DATABASE_URL not configured; skipping event.");
    return NextResponse.json({ received: true });
  }

  const event = eventPayload.event;
  const paymentEntity = eventPayload.payload?.payment?.entity;
  const orderEntity = eventPayload.payload?.order?.entity;

  try {
    if (event === "payment.captured" || event === "order.paid") {
      const orderId = paymentEntity?.order_id || orderEntity?.id;
      const paymentId = paymentEntity?.id ?? null;
      const paymentMethod = paymentEntity?.method ?? null;

      if (orderId) {
        const { tip, shouldNotify } = await markTipPaidIdempotent({
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          paymentMethod,
        });

        if (tip && shouldNotify) {
          await notifyNewTip(tip);
        }
      }
    } else if (event === "payment.failed") {
      const orderId = paymentEntity?.order_id || orderEntity?.id;
      const paymentId = paymentEntity?.id ?? null;
      if (orderId) {
        await markTipFailed(orderId, paymentId);
      }
    }
  } catch (error) {
    console.error(`[webhooks/razorpay] Error handling event ${event}:`, error);
    return NextResponse.json(
      { error: "Webhook processing error." },
      { status: 500 }
    );
  }

  return NextResponse.json({ received: true });
}
