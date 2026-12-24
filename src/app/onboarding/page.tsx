import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentCreator, sanitizeUsernameClaim } from "@/lib/creator-auth";
import { OnboardingForm } from "@/components/OnboardingForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Set up your page",
};

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ claim?: string }>;
}) {
  const creator = await getCurrentCreator();
  if (!creator) {
    redirect("/login");
  }
  if (creator.username) {
    redirect("/dashboard");
  }

  const params = await searchParams;
  const claim = sanitizeUsernameClaim(params.claim);

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-12 sm:py-16">
      <OnboardingForm
        initialClaim={claim}
        initialDisplayName={creator.displayName}
        avatarUrl={creator.avatarUrl}
      />
    </div>
  );
}
