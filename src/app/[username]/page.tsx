import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Globe } from "lucide-react";
import { isUsdEnabled, siteConfig } from "@/config/site";
import { getCurrentCreator } from "@/lib/creator-auth";
import { getPublicCreatorByUsername } from "@/lib/creators-service";
import { formatDisplayName } from "@/lib/format";
import { getPublicTipsAndStats } from "@/lib/tips-service";
import { SupporterWall } from "@/components/SupporterWall";
import { TipForm } from "@/components/TipForm";
import { CreatorAvatar } from "@/components/CreatorAvatar";
import { CreatorBanner } from "@/components/CreatorBanner";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const creator = await getPublicCreatorByUsername(username).catch(() => null);

  if (!creator) {
    return {
      title: `Page not found · ${siteConfig.name}`,
    };
  }

  return {
    title: `Support ${creator.displayName}`,
    description:
      creator.bio ||
      `Send a chai to support ${creator.displayName} on ${siteConfig.name}.`,
  };
}

export default async function CreatorPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const creator = await getPublicCreatorByUsername(username).catch(() => null);

  if (!creator) {
    notFound();
  }

  const [{ tips }, viewer] = await Promise.all([
    getPublicTipsAndStats(50, creator.id).catch(() => ({ tips: [] })),
    getCurrentCreator().catch(() => null),
  ]);
  const isOwner = Boolean(viewer && viewer.id === creator.id);

  const usdEnabled = isUsdEnabled();
  const displayName = formatDisplayName(creator.displayName) || creator.displayName;
  const firstName = displayName.trim().split(/\s+/)[0] || displayName;

  const socialItems = [
    creator.socials.website
      ? { label: "Website", href: creator.socials.website }
      : null,
    creator.socials.instagram
      ? { label: "Instagram", href: creator.socials.instagram }
      : null,
    creator.socials.youtube
      ? { label: "YouTube", href: creator.socials.youtube }
      : null,
    creator.socials.x ? { label: "X", href: creator.socials.x } : null,
    creator.socials.github ? { label: "GitHub", href: creator.socials.github } : null,
  ].filter(Boolean) as Array<{ label: string; href: string }>;

  return (
    <div className="w-full pb-20">
      {/* Playful cover banner (editable inline when signed in as the page owner) */}
      <CreatorBanner
        coverUrl={creator.coverUrl}
        coverColor={creator.coverColor}
        editable={isOwner}
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* Profile Header */}
        <div className="relative z-10 -mt-12 flex flex-col items-start gap-3 sm:-mt-14 sm:flex-row sm:items-start sm:gap-5">
          <CreatorAvatar
            src={creator.avatarUrl}
            name={displayName}
            sizeClass="h-24 w-24 sm:h-28 sm:w-28"
            textClass="text-2xl"
            className="border-4 border-[#FFFFFF] shadow-sm dark:border-[#14100D]"
            fallbackClassName="bg-[#2C1E14] text-[#F2B880]"
          />

          <div className="pt-0.5 sm:pt-[68px]">
            <h1 className="text-2xl font-bold leading-tight tracking-tight text-[#222222] sm:text-[28px] dark:text-[#F5F4F0]">
              {displayName}
            </h1>
            <p className="mt-1 text-sm font-medium text-[#666666] dark:text-[#A9A69E]">
              {creator.supportersCount}{" "}
              {creator.supportersCount === 1 ? "supporter" : "supporters"}
              {creator.totalUnits > 0 ? ` · ${creator.totalUnits} chais` : ""}
            </p>
          </div>
        </div>

        {/* Main 2-column Buy Me a Coffee Layout */}
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-10">
          {/* Support card first on mobile, right side on desktop */}
          <div className="order-1 lg:order-2 lg:col-span-5 lg:sticky lg:top-24">
            <TipForm
              creatorUsername={creator.username}
              creatorDisplayName={displayName}
              unitPriceInr={creator.unitPriceInr}
              usdEnabled={usdEnabled}
            />
          </div>

          {/* Bio + Socials + Supporters */}
          <div className="order-2 lg:order-1 lg:col-span-7">
            <div className="rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] p-6 dark:border-[#332920] dark:bg-[#1E1813]">
              <h2 className="text-base font-extrabold text-[#222222] dark:text-[#F5F4F0]">
                About {firstName}
              </h2>
              <p className="mt-2.5 whitespace-pre-wrap text-[15px] leading-relaxed text-[#444444] dark:text-[#D6D3CB]">
                {creator.bio ||
                  `Hey there! If you enjoy what I create, you can support my work by buying me a chai.`}
              </p>

              {socialItems.length > 0 ? (
                <div className="mt-5 flex flex-wrap gap-2">
                  {socialItems.map((item) => (
                    <a
                      key={item.label}
                      href={item.href}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF5EC] px-3.5 py-1.5 text-xs font-semibold text-[#444444] ring-1 ring-inset ring-[#EDE0CE] transition-colors hover:bg-[#F2EFE7] hover:text-[#222222] dark:bg-[#14100D] dark:text-[#D6D3CB] dark:ring-[#332920] dark:hover:text-[#D98A42]"
                    >
                      <Globe className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                      {item.label}
                      <ArrowUpRight className="h-3 w-3 opacity-60" aria-hidden="true" />
                    </a>
                  ))}
                </div>
              ) : null}
            </div>

            <SupporterWall tips={tips} creatorFirstName={firstName} />

            <div className="mt-10 text-center lg:text-left">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#888888] transition-colors hover:text-[#222222] dark:text-[#7D7A72] dark:hover:text-[#D98A42]"
              >
                Create your own Buy Me a Chai page →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
