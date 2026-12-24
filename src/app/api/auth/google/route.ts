import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import {
  createOAuthStateToken,
  getBaseUrl,
  getGoogleCallbackUrl,
  isGoogleOAuthConfigured,
  OAUTH_STATE_COOKIE_NAME,
  OAUTH_STATE_TTL_SECONDS,
  sanitizeNextPath,
  sanitizeUsernameClaim,
} from "@/lib/creator-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const claim = sanitizeUsernameClaim(searchParams.get("claim"));
  const next = sanitizeNextPath(searchParams.get("next"));
  const baseUrl = getBaseUrl(request);

  if (!isGoogleOAuthConfigured() || !isDatabaseConfigured()) {
    const loginUrl = new URL("/login", baseUrl);
    loginUrl.searchParams.set("error", "not_configured");
    if (claim) loginUrl.searchParams.set("claim", claim);
    return NextResponse.redirect(loginUrl);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID!.trim();
  const redirectUri = getGoogleCallbackUrl(request);
  const { nonce, token } = createOAuthStateToken(claim, next);

  const googleAuthUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  googleAuthUrl.searchParams.set("client_id", clientId);
  googleAuthUrl.searchParams.set("redirect_uri", redirectUri);
  googleAuthUrl.searchParams.set("response_type", "code");
  googleAuthUrl.searchParams.set("scope", "openid email profile");
  googleAuthUrl.searchParams.set("state", nonce);
  googleAuthUrl.searchParams.set("prompt", "select_account");

  const response = NextResponse.redirect(googleAuthUrl);
  response.cookies.set(OAUTH_STATE_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: OAUTH_STATE_TTL_SECONDS,
  });
  return response;
}
