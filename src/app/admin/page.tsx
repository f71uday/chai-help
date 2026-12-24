import type { Metadata } from "next";
import { AdminDashboard } from "@/components/AdminDashboard";
import { isUsdEnabled, siteConfig } from "@/config/site";
import { isAdminAuthenticated } from "@/lib/auth";
import { getAllCreatorsForAdmin } from "@/lib/creators-service";
import { EMPTY_TIP_STATS, getAdminTipsAndStats } from "@/lib/tips-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Admin — ${siteConfig.name}`,
  description: `Platform moderation and creator payouts dashboard for ${siteConfig.name}.`,
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();

  const [initialTipsData, initialCreatorData] = authenticated
    ? await Promise.all([
        getAdminTipsAndStats().catch(() => ({
          tips: [],
          stats: { ...EMPTY_TIP_STATS },
          databaseConfigured: false,
        })),
        getAllCreatorsForAdmin().catch(() => ({
          creators: [],
          payouts: [],
        })),
      ])
    : [
        {
          tips: [],
          stats: { ...EMPTY_TIP_STATS },
          databaseConfigured: true,
        },
        {
          creators: [],
          payouts: [],
        },
      ];

  return (
    <AdminDashboard
      initialAuthenticated={authenticated}
      initialTips={initialTipsData.tips}
      initialStats={initialTipsData.stats}
      initialCreators={initialCreatorData.creators}
      initialPayouts={initialCreatorData.payouts}
      initialDatabaseConfigured={initialTipsData.databaseConfigured}
      unitSingular={siteConfig.unit.singular}
      unitPlural={siteConfig.unit.plural}
      usdEnabled={isUsdEnabled()}
      siteName={siteConfig.name}
    />
  );
}
