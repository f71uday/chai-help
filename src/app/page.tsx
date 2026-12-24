import React from "react";
import { ArrowUpRight, Globe, MapPin } from "lucide-react";
import { getUsdToInrRate, isUsdEnabled, siteConfig } from "@/config/site";
import { formatMoney } from "@/lib/format";
import {
  EMPTY_TIP_STATS,
  getPublicTipsAndStats,
  type PublicTip,
  type TipStats,
} from "@/lib/tips-service";
import { SupporterWall } from "@/components/SupporterWall";
import { TipForm } from "@/components/TipForm";

export const dynamic = "force-dynamic";

function CreatorAvatar({ name }: { name: string }) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();

  return (
    <div
      aria-hidden="true"
      className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-[#E7E0D5] bg-[#F3E5D0] text-lg font-semibold tracking-tight text-[#7C4A15] dark:border-[#3A3024] dark:bg-[#2A2015] dark:text-[#E5B887]"
    >
      {initials}
    </div>
  );
}

function GithubIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

export default async function HomePage() {
  let initialTips: PublicTip[] = [];
  let stats: TipStats = EMPTY_TIP_STATS;

  try {
    const result = await getPublicTipsAndStats();
    initialTips = result.tips;
    stats = result.stats;
  } catch (error) {
    console.warn("[home] Falling back to empty tips state:", error);
  }

  const usdEnabled = isUsdEnabled();
  const usdToInrRate = getUsdToInrRate();

  const socialLinks = [
    siteConfig.socials.github
      ? { id: "creator-github-link", label: "GitHub", href: siteConfig.socials.github, icon: "github" as const }
      : null,
    siteConfig.socials.x
      ? { id: "creator-x-link", label: "X", href: siteConfig.socials.x, icon: "x" as const }
      : null,
    siteConfig.socials.website
      ? { id: "creator-website-link", label: "Website", href: siteConfig.socials.website, icon: "website" as const }
      : null,
  ].filter(Boolean) as Array<{
    id: string;
    label: string;
    href: string;
    icon: "github" | "x" | "website";
  }>;

  const hasTotals = stats.totalCount > 0;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
        {/* Right column on desktop, surfaced cleanly near the top on mobile */}
        <div className="order-1 lg:order-2 lg:col-span-5 lg:sticky lg:top-24">
          <TipForm usdEnabled={usdEnabled} usdToInrRate={usdToInrRate} />
        </div>

        {/* Left column on desktop: Creator identity + stats + supporter wall */}
        <div className="order-2 lg:order-1 lg:col-span-7">
          <section aria-labelledby="creator-heading" className="pb-8 border-b border-[#E7E0D5] dark:border-[#2E2A25]">
            <div className="flex items-start gap-4 sm:gap-5">
              <CreatorAvatar name={siteConfig.creatorName} />
              <div className="min-w-0 flex-1">
                <h1
                  id="creator-heading"
                  className="text-2xl font-semibold tracking-tight text-[#1C1917] sm:text-[28px] dark:text-[#F5EFE6]"
                >
                  {siteConfig.creatorName}
                </h1>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#57534E] dark:text-[#A8A29E]">
                  <span className="font-mono text-xs text-[#B45309] dark:text-[#F59E0B]">
                    {siteConfig.handle}
                  </span>
                  <span aria-hidden="true" className="text-[#D6CCB9] dark:text-[#3A342C]">
                    ·
                  </span>
                  <span>{siteConfig.role}</span>
                </div>
                <p className="mt-1.5 inline-flex items-center gap-1 text-xs text-[#78716C] dark:text-[#8C857D]">
                  <MapPin className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                  {siteConfig.location}
                </p>
              </div>
            </div>

            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-[#3A3530] dark:text-[#D6D0C7]">
              {siteConfig.bio}
            </p>

            {/* Social links */}
            {socialLinks.length > 0 ? (
              <div className="mt-5 flex flex-wrap items-center gap-2">
                {socialLinks.map((social) => (
                  <a
                    key={social.id}
                    id={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E0D5] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#57534E] transition-colors hover:border-[#D5C9B6] hover:text-[#1C1917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]/40 dark:border-[#2E2A25] dark:bg-[#1C1A17] dark:text-[#A8A29E] dark:hover:border-[#443D35] dark:hover:text-[#F5EFE6]"
                  >
                    {social.icon === "github" ? (
                      <GithubIcon className="h-3.5 w-3.5" />
                    ) : social.icon === "x" ? (
                      <XIcon className="h-3 w-3" />
                    ) : (
                      <Globe className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                    )}
                    {social.label}
                    <ArrowUpRight className="h-3 w-3 opacity-60" strokeWidth={1.75} aria-hidden="true" />
                  </a>
                ))}
              </div>
            ) : null}

            {/* Compact stats row */}
            <dl className="mt-7 grid grid-cols-3 gap-4 border-t border-[#E7E0D5]/80 pt-5 dark:border-[#2E2A25]/80">
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-wider text-[#78716C] dark:text-[#8C857D]">
                  Supporters
                </dt>
                <dd className="mt-1 font-mono text-lg font-semibold text-[#1C1917] dark:text-[#F5EFE6]">
                  {stats.totalCount}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-wider text-[#78716C] dark:text-[#8C857D]">
                  {siteConfig.unit.plural}
                </dt>
                <dd className="mt-1 font-mono text-lg font-semibold text-[#1C1917] dark:text-[#F5EFE6]">
                  {stats.totalUnits}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium uppercase tracking-wider text-[#78716C] dark:text-[#8C857D]">
                  Received
                </dt>
                <dd className="mt-1 font-mono text-lg font-semibold text-[#1C1917] dark:text-[#F5EFE6]">
                  {hasTotals ? (
                    <span className="flex flex-wrap items-baseline gap-x-2">
                      {stats.totalInrMinor > 0 || stats.totalUsdMinor === 0 ? (
                        <span>{formatMoney(stats.totalInrMinor, "INR")}</span>
                      ) : null}
                      {stats.totalUsdMinor > 0 ? (
                        <span className="text-sm font-medium text-[#57534E] dark:text-[#A8A29E]">
                          {formatMoney(stats.totalUsdMinor, "USD")}
                        </span>
                      ) : null}
                    </span>
                  ) : (
                    formatMoney(0, "INR")
                  )}
                </dd>
              </div>
            </dl>
          </section>

          <SupporterWall tips={initialTips} />
        </div>
      </div>
    </div>
  );
}
