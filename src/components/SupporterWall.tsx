"use client";

import React from "react";
import { Coffee, Lock } from "lucide-react";
import { siteConfig } from "@/config/site";
import { formatMoney, formatRelativeTime } from "@/lib/format";

import type { PublicTip } from "@/lib/tips-service";

interface SupporterWallProps {
  tips: PublicTip[];
}

const AVATAR_TONES = [
  "bg-[#F3E5D0] text-[#7C4A15] border-[#E7D2B3] dark:bg-[#2C2117] dark:text-[#E5B887] dark:border-[#403022]",
  "bg-[#E9E4DA] text-[#4E463C] border-[#DAD2C4] dark:bg-[#272420] dark:text-[#C8C0B4] dark:border-[#39342E]",
  "bg-[#E5EAE1] text-[#3E5238] border-[#D3DBC9] dark:bg-[#1E251C] dark:text-[#A9C2A0] dark:border-[#2F3A2C]",
  "bg-[#EEE3DD] text-[#6E4434] border-[#E0CFC5] dark:bg-[#2A201D] dark:text-[#D9AE9E] dark:border-[#3D2E2A]",
  "bg-[#E6E8EB] text-[#3F4A56] border-[#D4D8DD] dark:bg-[#1F2327] dark:text-[#AEB9C6] dark:border-[#31373D]",
];

function getInitials(name: string | null): string {
  const trimmed = name?.trim();
  if (!trimmed) return "A";
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 1).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getToneIndex(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % AVATAR_TONES.length;
}

export function SupporterWall({ tips }: SupporterWallProps) {
  return (
    <section aria-labelledby="supporter-wall-heading" className="pt-8">
      <div className="flex items-baseline justify-between border-b border-[#E7E0D5] pb-3.5 dark:border-[#2E2A25]">
        <h2
          id="supporter-wall-heading"
          className="text-base font-semibold tracking-tight text-[#1C1917] dark:text-[#F5EFE6]"
        >
          Recent supporters
        </h2>
        <span className="font-mono text-xs text-[#78716C] dark:text-[#8C857D]">
          {tips.length} {tips.length === 1 ? "note" : "notes"}
        </span>
      </div>

      {tips.length === 0 ? (
        <div
          id="supporter-wall-empty"
          className="mt-6 rounded-2xl border border-dashed border-[#DFD6C7] bg-[#FFFFFF]/60 px-6 py-10 text-center dark:border-[#2E2A25] dark:bg-[#1C1A17]/50"
        >
          <span className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#F3EDE3] text-[#B45309] dark:bg-[#25221E] dark:text-[#F59E0B]">
            <Coffee className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <p className="mt-3 text-sm font-medium text-[#1C1917] dark:text-[#F5EFE6]">
            The jar is freshly brewed
          </p>
          <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-[#78716C] dark:text-[#8C857D]">
            Be the first to send a {siteConfig.unit.singular} and leave a note on the wall.
          </p>
        </div>
      ) : (
        <ul id="supporter-wall-list" className="divide-y divide-[#E7E0D5]/80 dark:divide-[#2E2A25]/80">
          {tips.map((tip) => {
            const displayName = tip.supporterName?.trim() || "Anonymous";
            const toneClass = AVATAR_TONES[getToneIndex(tip.id || displayName)];
            const unitLabel =
              tip.units && tip.units > 0
                ? `${tip.units} ${tip.units === 1 ? siteConfig.unit.singular : siteConfig.unit.plural}`
                : null;
            const amountText = formatMoney(tip.displayAmount, tip.displayCurrency);
            const timestamp = tip.paidAt ?? tip.createdAt;

            return (
              <li
                key={tip.id}
                className="flex items-start gap-3.5 py-5 transition-colors first:pt-5 last:pb-2"
              >
                <div
                  aria-hidden="true"
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tracking-wide ${toneClass}`}
                >
                  {getInitials(tip.supporterName)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold text-[#1C1917] dark:text-[#F5EFE6]">
                        {displayName}
                      </span>
                      <span className="inline-flex items-center rounded-md border border-[#E7E0D5] bg-[#FFFFFF] px-2 py-0.5 font-mono text-[11px] font-medium text-[#57534E] dark:border-[#2E2A25] dark:bg-[#1C1A17] dark:text-[#C8C0B4]">
                        {unitLabel ? `${unitLabel} · ${amountText}` : amountText}
                      </span>
                    </div>

                    <time
                      dateTime={new Date(timestamp).toISOString()}
                      className="shrink-0 font-mono text-[11px] text-[#78716C] dark:text-[#8C857D]"
                    >
                      {formatRelativeTime(timestamp)}
                    </time>
                  </div>

                  {tip.isPrivate ? (
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs italic text-[#78716C] dark:text-[#8C857D]">
                      <Lock className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                      Left a private note
                    </p>
                  ) : tip.message ? (
                    <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#3A3530] dark:text-[#D6D0C7]">
                      {tip.message}
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
