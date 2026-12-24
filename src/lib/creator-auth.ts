import crypto from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import {
  authIdentities,
  creators,
  type Creator,
  type OAuthProvider,
} from "@/db/schema";
import { formatDisplayName } from "@/lib/format";

export const CREATOR_COOKIE_NAME = "chai_creator_session";
export const OAUTH_STATE_COOKIE_NAME = "chai_oauth_state";
export const CREATOR_SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
export const OAUTH_STATE_TTL_SECONDS = 60 * 10; // 10 minutes

let warnedDevSecret = false;

function sha256Buffer(value: string): Buffer {
  return crypto.createHash("sha256").update(value, "utf8").digest();
}

function timingSafeStringEqual(a: string, b: string): boolean {
  return crypto.timingSafeEqual(sha256Buffer(a), sha256Buffer(b));
}

function getSigningSecret(): string | null {
  const explicit = process.env.SESSION_SECRET?.trim();
  if (explicit) return explicit;

  const fallback =
    process.env.GOOGLE_CLIENT_SECRET?.trim() ||
    process.env.ADMIN_PASSWORD?.trim();
  if (!fallback) return null;

  if (!warnedDevSecret) {
    warnedDevSecret = true;
    console.warn(
      "[chai] SESSION_SECRET is not set. Deriving creator session signing key; set a dedicated SESSION_SECRET in production."
    );
  }

  return crypto
    .createHmac("sha256", fallback)
    .update("buy-me-a-chai:creator-session:v1")
    .digest("hex");
}

function sign(payload: string, secret: string): string {
  return crypto.createHmac("sha256", secret).update(payload, "utf8").digest("hex");
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() &&
      process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
}

export function getBaseUrl(request?: Request): string {
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (envUrl) {
    return envUrl.replace(/\/+$/, "");
  }
  if (request) {
    const url = new URL(request.url);
    return url.origin;
  }
  return "http://localhost:3000";
}

export function getGoogleCallbackUrl(request?: Request): string {
  return `${getBaseUrl(request)}/api/auth/google/callback`;
}

export function sanitizeNextPath(raw?: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/dashboard";
  }
  return raw;
}

export function sanitizeUsernameClaim(raw?: string | null): string {
  if (!raw) return "";
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 30);
}

export function createCreatorSessionToken(creatorId: string): string {
  const secret = getSigningSecret();
  if (!secret) {
    throw new Error(
      "SESSION_SECRET (or GOOGLE_CLIENT_SECRET) must be configured for creator sessions."
    );
  }
  const expiresAtMs = Date.now() + CREATOR_SESSION_TTL_SECONDS * 1000;
  const nonce = crypto.randomBytes(12).toString("hex");
  const encodedId = Buffer.from(creatorId, "utf8").toString("base64url");
  const payload = `${encodedId}.${expiresAtMs}.${nonce}`;
  const sig = sign(payload, secret);
  return `${payload}.${sig}`;
}

export function verifyCreatorSessionToken(token: string | undefined): string | null {
  if (!token) return null;
  const secret = getSigningSecret();
  if (!secret) return null;

  const parts = token.split(".");
  if (parts.length !== 4) return null;

  const [encodedId, expiresRaw, nonce, providedSig] = parts;
  if (!encodedId || !expiresRaw || !nonce || !providedSig) return null;

  const expiresAtMs = Number(expiresRaw);
  if (!Number.isFinite(expiresAtMs) || Date.now() > expiresAtMs) return null;

  const payload = `${encodedId}.${expiresRaw}.${nonce}`;
  const expectedSig = sign(payload, secret);
  if (!timingSafeStringEqual(providedSig, expectedSig)) return null;

  try {
    return Buffer.from(encodedId, "base64url").toString("utf8");
  } catch {
    return null;
  }
}

export function setCreatorSessionCookie(
  response: NextResponse,
  creatorId: string
): void {
  const token = createCreatorSessionToken(creatorId);
  response.cookies.set(CREATOR_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CREATOR_SESSION_TTL_SECONDS,
  });
}

export function clearCreatorSessionCookie(response: NextResponse): void {
  response.cookies.set(CREATOR_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionCreatorId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(CREATOR_COOKIE_NAME)?.value;
  return verifyCreatorSessionToken(token);
}

/**
 * Deduplicated per HTTP request via React cache() so Navbar + Page + Metadata
 * share a single DB lookup instead of firing multiple redundant queries.
 */
export const getCurrentCreator = cache(async (): Promise<Creator | null> => {
  if (!isDatabaseConfigured()) return null;
  const creatorId = await getSessionCreatorId();
  if (!creatorId) return null;

  try {
    const db = getDb();
    const [creator] = await db
      .select()
      .from(creators)
      .where(eq(creators.id, creatorId))
      .limit(1);
    return creator ?? null;
  } catch (error) {
    console.error("[creator-auth] Failed to fetch current creator:", error);
    return null;
  }
});

export interface OAuthStatePayload {
  nonce: string;
  claim: string;
  next: string;
  exp: number;
}

export function createOAuthStateToken(claim: string, next: string): {
  nonce: string;
  token: string;
} {
  const secret = getSigningSecret();
  if (!secret) {
    throw new Error("SESSION_SECRET or GOOGLE_CLIENT_SECRET is required.");
  }
  const nonce = crypto.randomBytes(16).toString("hex");
  const data: OAuthStatePayload = {
    nonce,
    claim: sanitizeUsernameClaim(claim),
    next: sanitizeNextPath(next),
    exp: Date.now() + OAUTH_STATE_TTL_SECONDS * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(data), "utf8").toString("base64url");
  const sig = sign(encoded, secret);
  return { nonce, token: `${encoded}.${sig}` };
}

export function verifyOAuthStateToken(
  token: string | undefined
): OAuthStatePayload | null {
  if (!token) return null;
  const secret = getSigningSecret();
  if (!secret) return null;

  const dotIdx = token.lastIndexOf(".");
  if (dotIdx <= 0) return null;
  const encoded = token.slice(0, dotIdx);
  const sig = token.slice(dotIdx + 1);
  if (!timingSafeStringEqual(sig, sign(encoded, secret))) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as OAuthStatePayload;
    if (!parsed || typeof parsed.nonce !== "string" || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface OAuthIdentityInput {
  provider: OAuthProvider;
  providerAccountId: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture?: string;
}

/**
 * Shared multi-provider sign-in helper (Google today, GitHub & others tomorrow):
 * 1. Match (provider, providerAccountId) in auth_identities.
 * 2. Otherwise, auto-link to an existing creator by verified email.
 * 3. Otherwise, create a new creator + auth_identities record.
 * Never overwrites custom uploaded or explicitly removed avatars (only refreshes "oauth").
 */
export async function findOrCreateCreatorFromOAuth(
  input: OAuthIdentityInput
): Promise<Creator> {
  const db = getDb();
  const normalizedEmail = input.email.trim().toLowerCase();

  // 1. Existing identity match
  const [identity] = await db
    .select()
    .from(authIdentities)
    .where(
      and(
        eq(authIdentities.provider, input.provider),
        eq(authIdentities.providerAccountId, input.providerAccountId)
      )
    )
    .limit(1);

  if (identity) {
    const [existing] = await db
      .select()
      .from(creators)
      .where(eq(creators.id, identity.creatorId))
      .limit(1);

    if (existing) {
      const shouldRefreshAvatar =
        existing.avatarSource === "oauth" &&
        Boolean(input.picture) &&
        existing.avatarUrl !== input.picture;

      if (shouldRefreshAvatar) {
        const [updated] = await db
          .update(creators)
          .set({
            avatarUrl: input.picture ?? null,
            updatedAt: new Date(),
          })
          .where(eq(creators.id, existing.id))
          .returning();
        if (updated) return updated;
      }

      return existing;
    }
  }

  // 2. Backwards compatibility for pre-auth_identities Google rows
  if (input.provider === "google") {
    const [legacy] = await db
      .select()
      .from(creators)
      .where(eq(creators.googleSub, input.providerAccountId))
      .limit(1);

    if (legacy) {
      await db
        .insert(authIdentities)
        .values({
          creatorId: legacy.id,
          provider: "google",
          providerAccountId: input.providerAccountId,
          email: normalizedEmail,
        })
        .onConflictDoNothing();
      return legacy;
    }
  }

  // 3. Auto-link by verified email across OAuth providers (e.g. Google <-> GitHub)
  if (input.emailVerified && normalizedEmail) {
    const [byEmail] = await db
      .select()
      .from(creators)
      .where(sql`lower(${creators.email}) = ${normalizedEmail}`)
      .limit(1);

    if (byEmail) {
      await db
        .insert(authIdentities)
        .values({
          creatorId: byEmail.id,
          provider: input.provider,
          providerAccountId: input.providerAccountId,
          email: normalizedEmail,
        })
        .onConflictDoNothing();

      if (byEmail.avatarSource === "oauth" && input.picture && !byEmail.avatarUrl) {
        const [updated] = await db
          .update(creators)
          .set({ avatarUrl: input.picture, updatedAt: new Date() })
          .where(eq(creators.id, byEmail.id))
          .returning();
        if (updated) return updated;
      }

      return byEmail;
    }
  }

  // 4. First-time creator signup
  const [created] = await db
    .insert(creators)
    .values({
      googleSub: input.provider === "google" ? input.providerAccountId : null,
      email: normalizedEmail,
      displayName: formatDisplayName(input.name) || normalizedEmail.split("@")[0],
      avatarUrl: input.picture ?? null,
      avatarSource: input.picture ? "oauth" : "default",
      coverColor: "#D4A373",
      unitPriceInr: 50,
      socials: {},
    })
    .returning();

  await db
    .insert(authIdentities)
    .values({
      creatorId: created.id,
      provider: input.provider,
      providerAccountId: input.providerAccountId,
      email: normalizedEmail,
    })
    .onConflictDoNothing();

  return created;
}

export interface GoogleUserProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
  name: string;
  picture?: string;
}

export async function exchangeGoogleCodeForProfile(
  code: string,
  redirectUri: string
): Promise<GoogleUserProfile> {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error("Google OAuth credentials are not configured.");
  }

  const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });

  if (!tokenResponse.ok) {
    const text = await tokenResponse.text().catch(() => "");
    throw new Error(
      `Google token exchange failed (${tokenResponse.status}): ${text.slice(0, 200)}`
    );
  }

  const tokenData = (await tokenResponse.json()) as {
    access_token?: string;
  };
  if (!tokenData.access_token) {
    throw new Error("Google token response did not include an access_token.");
  }

  const userinfoRes = await fetch(
    "https://openidconnect.googleapis.com/v1/userinfo",
    {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    }
  );

  if (!userinfoRes.ok) {
    throw new Error(`Google userinfo request failed (${userinfoRes.status}).`);
  }

  const profile = (await userinfoRes.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };

  if (!profile.sub || !profile.email) {
    throw new Error("Google profile missing required sub or email field.");
  }

  return {
    sub: profile.sub,
    email: profile.email,
    emailVerified: profile.email_verified !== false,
    name: profile.name?.trim() || profile.email.split("@")[0],
    picture: typeof profile.picture === "string" ? profile.picture : undefined,
  };
}
