import React from "react";
import Link from "next/link";
import { ArrowRight, Heart, Share2, Sparkles } from "lucide-react";
import { EXAMPLE_CREATORS } from "@/config/site";
import { getCurrentCreator } from "@/lib/creator-auth";
import { getFeaturedCreators } from "@/lib/creators-service";
import { formatDisplayName } from "@/lib/format";
import { ClaimUsernameForm } from "@/components/ClaimUsernameForm";
import { CreatorAvatar } from "@/components/CreatorAvatar";
import { CreatorBanner } from "@/components/CreatorBanner";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [currentCreator, realCreators] = await Promise.all([
    getCurrentCreator().catch(() => null),
    getFeaturedCreators(6).catch(() => []),
  ]);

  const hasRealCreators = realCreators.length > 0;

  return (
    <div className="w-full">
      {/* Hero */}
      <section className="mx-auto max-w-4xl px-4 pb-16 pt-16 text-center sm:px-6 sm:pb-24 sm:pt-24">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF5EC] px-4 py-1.5 text-xs font-semibold text-[#444444] ring-1 ring-inset ring-[#EDE0CE] dark:bg-[#1E1813] dark:text-[#D6D3CB] dark:ring-[#332920]">
          <Sparkles className="h-3.5 w-3.5 text-[#A8541A] dark:text-[#E5A362]" strokeWidth={2} aria-hidden="true" />
          For creators, writers, artists, teachers &amp; anyone making things
        </span>

        <h1 className="mx-auto mt-6 max-w-2xl text-4xl font-extrabold tracking-tight text-[#222222] sm:text-6xl sm:leading-[1.08] dark:text-[#F5F4F0]">
          Fund your creative work, one{" "}
          <span className="relative inline-block">
            <span className="relative z-10">chai</span>
            <span
              aria-hidden="true"
              className="absolute bottom-1 left-0 right-0 h-3 -rotate-1 rounded-sm bg-[#E2B588]/65 dark:bg-[#D98A42]/35"
            />
          </span>{" "}
          at a time.
        </h1>

        <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-[#666666] sm:text-lg dark:text-[#A9A69E]">
          Accept support. Share a simple link. Start in under a minute — no store or subscriptions needed.
        </p>

        <div className="mt-9">
          <ClaimUsernameForm
            signedIn={Boolean(currentCreator)}
            hasUsername={Boolean(currentCreator?.username)}
          />
          <p className="mt-3.5 text-xs text-[#888888] dark:text-[#7D7A72]">
            It&apos;s free to create your page. Supporters pay quickly via UPI, cards &amp; netbanking.
          </p>
        </div>
      </section>

      {/* Simple 3-step explainer */}
      <section className="border-y border-[#EDE0CE] bg-[#FBF5EC] py-16 sm:py-20 dark:border-[#332920] dark:bg-[#18130F]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="mx-auto max-w-xl text-center">
            <h2 className="text-2xl font-extrabold tracking-tight text-[#222222] sm:text-3xl dark:text-[#F5F4F0]">
              Collect support in 3 easy steps
            </h2>
            <p className="mt-2.5 text-sm text-[#666666] sm:text-base dark:text-[#A9A69E]">
              Everything stays simple so your audience can say thanks in two taps.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                icon: Sparkles,
                title: "1. Claim your page",
                body: "Sign in with Google, pick your link, add a short bio, and set your chai price.",
              },
              {
                icon: Share2,
                title: "2. Share your link",
                body: "Drop your page link in your bio, videos, newsletter, posts, or anywhere people follow you.",
              },
              {
                icon: Heart,
                title: "3. Get supported",
                body: "People send you chais with a kind note — no login required for them, and you see every rupee in your dashboard.",
              },
            ].map((step) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] p-7 dark:border-[#332920] dark:bg-[#1E1813]"
                >
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-[#A8541A] text-[#FFFFFF]">
                    <Icon className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-base font-bold text-[#222222] dark:text-[#F5F4F0]">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#666666] dark:text-[#A9A69E]">
                    {step.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Creator showcase */}
      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#222222] sm:text-3xl dark:text-[#F5F4F0]">
              {hasRealCreators ? "Creators on Buy Me a Chai" : "See what your page looks like"}
            </h2>
            <p className="mt-1.5 text-sm text-[#666666] dark:text-[#A9A69E]">
              {hasRealCreators
                ? "Discover people sharing their work and send them a chai."
                : "Example pages showing how simple, warm, and welcoming every creator link feels."}
            </p>
          </div>
          {!hasRealCreators ? (
            <span className="rounded-full bg-[#FBF5EC] px-3 py-1 text-xs font-medium text-[#666666] ring-1 ring-inset ring-[#EDE0CE] dark:bg-[#1E1813] dark:text-[#A9A69E] dark:ring-[#332920]">
              Example previews
            </span>
          ) : null}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {hasRealCreators
            ? realCreators.map((creator) => {
                return (
                  <Link
                    key={creator.id}
                    href={`/${creator.username}`}
                    className="group overflow-hidden rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] transition-transform hover:-translate-y-0.5 hover:shadow-md hover:shadow-black/[0.04] dark:border-[#332920] dark:bg-[#1E1813] dark:hover:border-[#45423A]"
                  >
                    <CreatorBanner
                      coverUrl={creator.coverUrl}
                      coverColor={creator.coverColor}
                      heightClass="h-20"
                    />
                    <div className="px-6 pb-6">
                      <div className="relative z-10 -mt-8 flex items-end justify-between">
                        <CreatorAvatar
                          src={creator.avatarUrl}
                          name={creator.displayName}
                          sizeClass="h-16 w-16"
                          textClass="text-lg"
                          className="border-4 border-[#FFFFFF] dark:border-[#1E1813]"
                        />
                        <span className="rounded-full bg-[#FBF5EC] px-2.5 py-1 text-xs font-semibold text-[#555555] dark:bg-[#25241F] dark:text-[#D6D3CB]">
                          ₹{creator.unitPriceInr} / chai
                        </span>
                      </div>
                      <h3 className="mt-3 text-base font-bold text-[#222222] group-hover:underline dark:text-[#F5F4F0]">
                        {formatDisplayName(creator.displayName)}
                      </h3>
                      <p className="text-xs font-medium text-[#888888] dark:text-[#8C8980]">
                        /{creator.username} · {creator.supportersCount}{" "}
                        {creator.supportersCount === 1 ? "supporter" : "supporters"}
                      </p>
                      {creator.bio ? (
                        <p className="mt-2.5 line-clamp-2 text-sm text-[#666666] dark:text-[#A9A69E]">
                          {creator.bio}
                        </p>
                      ) : null}
                    </div>
                  </Link>
                );
              })
            : EXAMPLE_CREATORS.map((example) => (
                <div
                  key={example.username}
                  className="overflow-hidden rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] dark:border-[#332920] dark:bg-[#1E1813]"
                >
                  <div
                    className="h-20 w-full"
                    style={{ backgroundColor: example.coverColor }}
                  />
                  <div className="px-6 pb-6">
                    <div className="-mt-8 flex items-end justify-between">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-[#FFFFFF] bg-[#222222] text-lg font-extrabold text-[#D98A42] dark:border-[#1E1813]">
                        {example.initials}
                      </div>
                      <span className="rounded-full bg-[#FBF5EC] px-2.5 py-1 text-xs font-semibold text-[#555555] dark:bg-[#25241F] dark:text-[#D6D3CB]">
                        {example.category}
                      </span>
                    </div>
                    <h3 className="mt-3 text-base font-bold text-[#222222] dark:text-[#F5F4F0]">
                      {example.displayName}
                    </h3>
                    <p className="text-xs font-medium text-[#888888] dark:text-[#8C8980]">
                      buymeachai/{example.username} · {example.supportersCount} supporters
                    </p>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#666666] dark:text-[#A9A69E]">
                      {example.bio}
                    </p>
                  </div>
                </div>
              ))}
        </div>

        {/* Bottom CTA */}
        <div className="mt-16 rounded-3xl bg-[#A8541A] px-6 py-12 text-center sm:px-10">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#FFFFFF] sm:text-3xl">
            Ready to start collecting support?
          </h2>
          <p className="mx-auto mt-2.5 max-w-md text-sm font-medium text-[#FBF3E7]/90 sm:text-base">
            Set up your free Buy Me a Chai page in less than a minute.
          </p>
          <Link
            id="bottom-cta-btn"
            href={currentCreator ? (currentCreator.username ? "/dashboard" : "/onboarding") : "/login"}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#FFFFFF] px-7 py-3.5 text-sm font-bold text-[#7A3B12] transition-transform hover:bg-[#FBF3E7] active:scale-[0.98]"
          >
            {currentCreator ? "Go to my dashboard" : "Start my page"}
            <ArrowRight className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
