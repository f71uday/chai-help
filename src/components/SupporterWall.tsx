"use client";

import React from "react";
import { Coffee } from "lucide-react";
import { formatMoney, formatRelativeTime } from "@/lib/format";
import type { PublicTip } from "@/lib/tips-service";

interface SupporterWallProps {
  tips: PublicTip[];
  creatorFirstName?: string;
}

const AVATAR_TONES = [
  "bg-[#FFF2A6] text-[#5C4900] dark:bg-[#3A3313] dark:text-[#F2B880]",
  "bg-[#FFE1C6] text-[#7A3B0E] dark:bg-[#362214] dark:text-[#FDBA74]",
  "bg-[#D9F4E5] text-[#17593A] dark:bg-[#163022] dark:text-[#86EFAC]",
  "bg-[#D8EEFF] text-[#194A73] dark:bg-[#15283B] dark:text-[#93C5FD]",
  "bg-[#ECE3FF] text-[#4C2A85] dark:bg-[#261B3D] dark:text-[#C4B5FD]",
];

function getInitials(name: string | null): string {
  const trimmed = name?.trim();
  if (!trimmed) return "S";
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 1).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getToneIndex(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % AVATAR_TONES.length;
}

export function SupporterWall({ tips, creatorFirstName }: SupporterWallProps) {
  return (
    <section aria-labelledby="supporter-wall-heading" className="mt-8">
      <h2
        id="supporter-wall-heading"
        className="text-base font-extrabold tracking-tight text-[#222222] dark:text-[#F5F4F0]"
      >
        Recent supporters
      </h2>

      {tips.length === 0 ? (
        <div
          id="supporter-wall-empty"
          className="mt-4 rounded-3xl border border-dashed border-[#DFDCD2] bg-[#FBF5EC] px-6 py-10 text-center dark:border-[#332920] dark:bg-[#1E1813]/60"
        >
          <span className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#A8541A] text-[#FFFFFF]">
            <Coffee className="h-5 w-5" strokeWidth={2.1} aria-hidden="true" />
          </span>
          <p className="mt-3 text-sm font-bold text-[#222222] dark:text-[#F5F4F0]">
            Be the first one to support{creatorFirstName ? ` ${creatorFirstName}` : ""}
          </p>
          <p className="mx-auto mt-1 max-w-xs text-xs text-[#666666] dark:text-[#A9A69E]">
            Your note will show up right here once you send a chai.
          </p>
        </div>
      ) : (
        <ul id="supporter-wall-list" className="mt-4 space-y-3">
          {tips.map((tip) => {
            const displayName = tip.supporterName?.trim() || "Someone";
            const toneClass = AVATAR_TONES[getToneIndex(tip.id || displayName)];
            const qty = tip.units && tip.units > 0 ? tip.units : null;
            const amountText = formatMoney(tip.displayAmount, tip.displayCurrency);
            const timestamp = tip.paidAt ?? tip.createdAt;

            return (
              <li
                key={tip.id}
                className="rounded-2xl border border-[#EDE0CE] bg-[#FFFFFF] p-4 dark:border-[#332920] dark:bg-[#1E1813]"
              >
                <div className="flex items-start gap-3">
                  <div
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${toneClass}`}
                  >
                    {getInitials(tip.supporterName)}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm text-[#444444] dark:text-[#D6D3CB]">
                        <span className="font-bold text-[#222222] dark:text-[#F5F4F0]">
                          {displayName}
                        </span>{" "}
                        {qty
                          ? `bought ${qty} ${qty === 1 ? "chai" : "chais"}`
                          : `sent ${amountText}`}
                      </p>
                      <time
                        dateTime={new Date(timestamp).toISOString()}
                        className="shrink-0 text-xs text-[#888888] dark:text-[#7D7A72]"
                      >
                        {formatRelativeTime(timestamp)}
                      </time>
                    </div>

                    {tip.message ? (
                      <p className="mt-2 rounded-xl bg-[#FBF5EC] px-3.5 py-2.5 text-sm leading-relaxed text-[#333333] dark:bg-[#14100D] dark:text-[#D6D3CB]">
                        {tip.message}
                      </p>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
