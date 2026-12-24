import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import {
  exchangeGoogleCodeForProfile,
  findOrCreateCreatorFromOAuth,
  getBaseUrl,
  getGoogleCallbackUrl,
  OAUTH_STATE_COOKIE_NAME,
  setCreatorSessionCookie,
  verifyOAuthStateToken,
} from "@/lib/creator-auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const baseUrl = getBaseUrl(request);
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const stateParam = searchParams.get("state");
  const oauthError = searchParams.get("error");

  const redirectToLogin = (reason: string) => {
    const url = new URL("/login", baseUrl);
    url.searchParams.set("error", reason);
    const res = NextResponse.redirect(url);
    res.cookies.set(OAUTH_STATE_COOKIE_NAME, "", {
      httpOnly: true,
      path: "/",
      maxAge: 0,
    });
    return res;
  };

  if (oauthError) {
    return redirectToLogin("cancelled");
  }

  if (!code || !stateParam) {
    return redirectToLogin("invalid_callback");
  }

  const cookieStore = await cookies();
  const stateCookie = cookieStore.get(OAUTH_STATE_COOKIE_NAME)?.value;
  const stateData = verifyOAuthStateToken(stateCookie);

  if (!stateData || stateData.nonce !== stateParam) {
    return redirectToLogin("invalid_state");
  }

  if (!isDatabaseConfigured()) {
    return redirectToLogin("not_configured");
  }

  try {
    const redirectUri = getGoogleCallbackUrl(request);
    const profile = await exchangeGoogleCodeForProfile(code, redirectUri);

    const creator = await findOrCreateCreatorFromOAuth({
      provider: "google",
      providerAccountId: profile.sub,
      email: profile.email,
      emailVerified: profile.emailVerified,
      name: profile.name,
      picture: profile.picture,
    });

    const destination = creator.username
      ? new URL(stateData.next || "/dashboard", baseUrl)
      : new URL("/onboarding", baseUrl);

    if (!creator.username && stateData.claim) {
      destination.searchParams.set("claim", stateData.claim);
    }

    const response = NextResponse.redirect(destination);
    setCreatorSessionCookie(response, creator.id);
    response.cookies.set(OAUTH_STATE_COOKIE_NAME, "", {
      httpOnly: true,
      path: "/",
      maxAge: 0,
    });
    return response;
  } catch (error) {
    console.error("[auth/google/callback] OAuth sign-in failed:", error);
    return redirectToLogin("oauth_failed");
  }
}
