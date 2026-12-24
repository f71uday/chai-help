import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getBaseUrl, getCurrentCreator } from "@/lib/creator-auth";
import { getCreatorDashboardData } from "@/lib/creators-service";
import { CreatorDashboard } from "@/components/CreatorDashboard";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard",
  robots: { index: false, follow: false },
};

export default async function DashboardPage() {
  const creator = await getCurrentCreator();
  if (!creator) {
    redirect("/login");
  }
  if (!creator.username) {
    redirect("/onboarding");
  }

  const dashboard = await getCreatorDashboardData(creator.id);

  return (
    <CreatorDashboard
      creator={{
        id: creator.id,
        email: creator.email,
        username: creator.username,
        displayName: creator.displayName,
        bio: creator.bio ?? "",
        avatarUrl: creator.avatarUrl,
        coverUrl: creator.coverUrl,
        coverColor: creator.coverColor,
        unitPriceInr: creator.unitPriceInr,
        socials: creator.socials ?? {},
        payoutUpi: creator.payoutUpi ?? "",
        payoutNotes: creator.payoutNotes ?? "",
      }}
      tips={dashboard.tips}
      payouts={dashboard.payouts}
      ledger={dashboard.ledger}
      siteUrl={getBaseUrl()}
    />
  );
}
