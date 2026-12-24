import crypto from "node:crypto";
import Razorpay from "razorpay";
import {
  getUsdToInrRate,
  isUsdEnabled,
  type SupportedCurrency,
} from "@/config/site";

export interface ResolvedChargeAmount {
  displayCurrency: SupportedCurrency;
  displayAmountMinor: number;
  chargeCurrency: SupportedCurrency;
  chargeAmountMinor: number;
  convertedFromUsd: boolean;
}

let cachedClient: { keyId: string; keySecret: string; instance: Razorpay } | null =
  null;

function timingSafeHexEqual(expected: string, provided: string): boolean {
  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Returns true when server-side Razorpay credentials are configured.
 */
export function isRazorpayConfigured(): boolean {
  return Boolean(
    process.env.RAZORPAY_KEY_ID?.trim() &&
      process.env.RAZORPAY_KEY_SECRET?.trim()
  );
}

/**
 * Returns the public Razorpay key ID safe to send to Razorpay Checkout.
 */
export function getPublicRazorpayKey(): string {
  return (
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() ||
    process.env.RAZORPAY_KEY_ID?.trim() ||
    ""
  );
}

/**
 * Lazily creates and caches the Razorpay SDK client.
 */
export function getRazorpayClient(): Razorpay {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  if (!keyId || !keySecret) {
    throw new Error(
      "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET."
    );
  }

  if (
    cachedClient &&
    cachedClient.keyId === keyId &&
    cachedClient.keySecret === keySecret
  ) {
    return cachedClient.instance;
  }

  const instance = new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });

  cachedClient = { keyId, keySecret, instance };
  return instance;
}

/**
 * Converts a user-selected display currency/amount into the actual Razorpay charge currency/amount.
 * When RAZORPAY_ENABLE_USD is not "true", USD selections are converted to INR using USD_TO_INR_RATE.
 */
export function resolveChargeAmount(
  displayCurrency: SupportedCurrency,
  amountMajor: number
): ResolvedChargeAmount {
  const displayAmountMinor = Math.round(amountMajor * 100);

  if (displayCurrency === "USD" && !isUsdEnabled()) {
    const rate = getUsdToInrRate();
    const chargeAmountMinor = Math.round(amountMajor * rate * 100);
    return {
      displayCurrency: "USD",
      displayAmountMinor,
      chargeCurrency: "INR",
      chargeAmountMinor,
      convertedFromUsd: true,
    };
  }

  return {
    displayCurrency,
    displayAmountMinor,
    chargeCurrency: displayCurrency,
    chargeAmountMinor: displayAmountMinor,
    convertedFromUsd: false,
  };
}

/**
 * Verifies the signature returned by Razorpay Checkout using HMAC-SHA256.
 */
export function verifyCheckoutSignature({
  orderId,
  paymentId,
  signature,
}: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keySecret || !orderId || !paymentId || !signature) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", keySecret)
    .update(`${orderId}|${paymentId}`, "utf8")
    .digest("hex");

  return timingSafeHexEqual(expected, signature);
}

/**
 * Verifies the X-Razorpay-Signature header against the raw webhook request body.
 */
export function verifyWebhookSignature(
  rawBody: string,
  signature: string | null
): boolean {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!webhookSecret || !signature) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody, "utf8")
    .digest("hex");

  return timingSafeHexEqual(expected, signature);
}
