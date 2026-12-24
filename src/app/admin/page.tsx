import type { Metadata } from "next";
import { AdminDashboard } from "@/components/AdminDashboard";
import { isUsdEnabled, siteConfig } from "@/config/site";
import { isAdminAuthenticated } from "@/lib/auth";
import { EMPTY_TIP_STATS, getAdminTipsAndStats } from "@/lib/tips-service";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Admin — ${siteConfig.name}`,
  description: `Private moderation and transaction dashboard for ${siteConfig.name}.`,
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();

  // Never query or serialize tip records/emails into HTML for unauthenticated requests
  const initialData = authenticated
    ? await getAdminTipsAndStats().catch(() => ({
        tips: [],
        stats: { ...EMPTY_TIP_STATS },
        databaseConfigured: false,
      }))
    : {
        tips: [],
        stats: { ...EMPTY_TIP_STATS },
        databaseConfigured: true,
      };

  return (
    <AdminDashboard
      initialAuthenticated={authenticated}
      initialTips={initialData.tips}
      initialStats={initialData.stats}
      initialDatabaseConfigured={initialData.databaseConfigured}
      unitSingular={siteConfig.unit.singular}
      unitPlural={siteConfig.unit.plural}
      usdEnabled={isUsdEnabled()}
      siteName={siteConfig.name}
    />
  );
}
