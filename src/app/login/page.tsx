import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertCircle, ArrowLeft, Info } from "lucide-react";
import { siteConfig } from "@/config/site";
import { isDatabaseConfigured } from "@/db";
import {
  getCurrentCreator,
  isGoogleOAuthConfigured,
  sanitizeUsernameClaim,
} from "@/lib/creator-auth";
import { ChaiCupMark } from "@/components/Navbar";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Sign in",
  description: `Sign in with Google to create or manage your ${siteConfig.name} page.`,
};

function GoogleLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

const ERROR_MESSAGES: Record<string, string> = {
  cancelled: "Google sign-in was cancelled. You can try again whenever you're ready.",
  invalid_state: "Your sign-in session expired. Please try again.",
  invalid_callback: "Google sign-in did not return a valid response. Please try again.",
  oauth_failed: "Could not complete Google sign-in. Please double-check your OAuth settings.",
  not_configured:
    "Google Sign-In isn't configured yet. Add DATABASE_URL, GOOGLE_CLIENT_ID, and GOOGLE_CLIENT_SECRET to .env to enable sign-in.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ claim?: string; error?: string }>;
}) {
  const params = await searchParams;
  const claim = sanitizeUsernameClaim(params.claim);
  const currentCreator = await getCurrentCreator().catch(() => null);

  if (currentCreator) {
    if (currentCreator.username) {
      redirect("/dashboard");
    }
    redirect(claim ? `/onboarding?claim=${encodeURIComponent(claim)}` : "/onboarding");
  }

  const configured = isGoogleOAuthConfigured() && isDatabaseConfigured();
  const errorKey = params.error || (!configured ? "not_configured" : "");
  const errorText = errorKey ? ERROR_MESSAGES[errorKey] : null;
  const isSetupInfo = errorKey === "not_configured";

  const authHref = claim
    ? `/api/auth/google?claim=${encodeURIComponent(claim)}`
    : "/api/auth/google";

  return (
    <div className="mx-auto flex w-full max-w-md flex-col justify-center px-4 py-16 sm:py-24">
      <Link
        href="/"
        className="mb-8 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-[#666666] transition-colors hover:text-[#222222] dark:text-[#A9A69E] dark:hover:text-[#F5F4F0]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back home
      </Link>

      <div className="rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] p-7 text-center shadow-sm shadow-black/[0.04] sm:p-8 dark:border-[#332920] dark:bg-[#1E1813] dark:shadow-none">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#A8541A] text-[#FFFFFF]">
          <ChaiCupMark className="h-6 w-6" />
        </span>

        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-[#222222] dark:text-[#F5F4F0]">
          {claim ? `Claim buymeachai/${claim}` : "Welcome to Buy Me a Chai"}
        </h1>
        <p className="mt-2 text-sm text-[#666666] dark:text-[#A9A69E]">
          Sign in with Google to launch your page and start accepting support.
        </p>

        {errorText ? (
          <div
            role="alert"
            className={`mt-5 flex items-start gap-2 rounded-2xl px-4 py-3 text-left text-xs leading-relaxed ${
              isSetupInfo
                ? "bg-[#FBF3E7] text-[#7A3B12] ring-1 ring-inset ring-[#E6CCB0] dark:bg-[#241B13] dark:text-[#F2B880] dark:ring-[#4A3422]"
                : "bg-[#FEF2F2] text-[#991B1B] ring-1 ring-inset ring-[#FECACA] dark:bg-[#2A1515] dark:text-[#FCA5A5] dark:ring-[#4A2020]"
            }`}
          >
            {isSetupInfo ? (
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{errorText}</span>
          </div>
        ) : null}

        <a
          id="google-signin-btn"
          href={authHref}
          className="mt-6 inline-flex w-full items-center justify-center gap-3 rounded-full border border-[#DDD9CE] bg-[#FFFFFF] px-5 py-3.5 text-sm font-bold text-[#222222] transition-colors hover:bg-[#FBF5EC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#222222]/25 dark:border-[#3A372E] dark:bg-[#25241F] dark:text-[#F5F4F0] dark:hover:bg-[#332920]"
        >
          <GoogleLogo className="h-5 w-5" />
          Continue with Google
        </a>

        <p className="mt-5 text-[11px] leading-relaxed text-[#888888] dark:text-[#7D7A72]">
          By continuing, you agree to our{" "}
          <Link href="/terms" className="underline hover:text-[#222222] dark:hover:text-[#F5F4F0]">
            Terms
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="underline hover:text-[#222222] dark:hover:text-[#F5F4F0]">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
