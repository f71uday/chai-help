import crypto from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "chai_admin_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

let warnedMissingSessionSecret = false;

function sha256Buffer(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

/**
 * Constant-time string comparison using fixed-length SHA-256 digests
 * so neither content nor length leaks via timing.
 */
function timingSafeStringEqual(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

function getSigningSecret(): string | null {
  const explicitSecret = process.env.SESSION_SECRET?.trim();
  if (explicitSecret) {
    return explicitSecret;
  }

  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    return null;
  }

  if (!warnedMissingSessionSecret) {
    warnedMissingSessionSecret = true;
    console.warn(
      "[chai-jar] SESSION_SECRET is not set. Deriving cookie signing key from ADMIN_PASSWORD; set a dedicated random SESSION_SECRET in production."
    );
  }

  return crypto
    .createHmac("sha256", adminPassword)
    .update("chai-jar:admin-session-key:v1")
    .digest("hex");
}

function signPayload(payload: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("hex");
}

/**
 * Verifies the supplied password against ADMIN_PASSWORD in constant time.
 */
export function verifyAdminPassword(input: string): boolean {
  const configuredPassword = process.env.ADMIN_PASSWORD;
  if (!configuredPassword || !input) {
    return false;
  }
  return timingSafeStringEqual(input, configuredPassword);
}

/**
 * Creates a signed, expiring session token (`<expiresAtMs>.<nonce>.<signature>`).
 */
export function createSessionToken(): string {
  const secret = getSigningSecret();
  if (!secret) {
    throw new Error(
      "ADMIN_PASSWORD (and ideally SESSION_SECRET) must be configured to create admin sessions."
    );
  }

  const expiresAtMs = Date.now() + SESSION_TTL_SECONDS * 1000;
  const nonce = crypto.randomBytes(16).toString("hex");
  const payload = `${expiresAtMs}.${nonce}`;
  const signature = signPayload(payload, secret);
  return `${payload}.${signature}`;
}

/**
 * Validates token format, HMAC-SHA256 signature (constant-time), and expiry.
 */
export function verifySessionToken(token: string | undefined): boolean {
  if (!token) {
    return false;
  }

  const secret = getSigningSecret();
  if (!secret) {
    return false;
  }

  const parts = token.split(".");
  if (parts.length !== 3) {
    return false;
  }

  const [expiresAtStr, nonce, providedSignature] = parts;
  if (!expiresAtStr || !nonce || !providedSignature) {
    return false;
  }

  const expiresAtMs = Number(expiresAtStr);
  if (!Number.isSafeInteger(expiresAtMs) || Date.now() >= expiresAtMs) {
    return false;
  }

  const expectedSignature = signPayload(`${expiresAtStr}.${nonce}`, secret);
  return timingSafeStringEqual(providedSignature, expectedSignature);
}

/**
 * Checks whether the current request carries a valid admin session cookie.
 */
export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
