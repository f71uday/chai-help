"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Coffee,
  Copy,
  ExternalLink,
  Loader2,
  LogOut,
  Settings,
  Wallet,
} from "lucide-react";
import { siteConfig } from "@/config/site";
import { formatDisplayName, formatMoney, formatRelativeTime } from "@/lib/format";
import { CreatorAvatar } from "./CreatorAvatar";
import { AvatarUploader } from "./AvatarUploader";
import { BannerUploader } from "./BannerUploader";
import type { CreatorSocials } from "@/db/schema";
import type {
  CreatorDashboardTip,
  CreatorLedgerSummary,
  CreatorPayoutRecord,
} from "@/lib/creators-service";

interface CreatorProfileData {
  id: string;
  email: string;
  username: string;
  displayName: string;
  bio: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  coverColor: string;
  unitPriceInr: number;
  socials: CreatorSocials;
  payoutUpi: string;
  payoutNotes: string;
}

interface CreatorDashboardProps {
  creator: CreatorProfileData;
  tips: CreatorDashboardTip[];
  payouts: CreatorPayoutRecord[];
  ledger: CreatorLedgerSummary;
  siteUrl: string;
}

type TabKey = "supporters" | "payouts" | "settings";

export function CreatorDashboard({
  creator: initialCreator,
  tips,
  payouts,
  ledger,
  siteUrl,
}: CreatorDashboardProps) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>("supporters");
  const [copied, setCopied] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [profile, setProfile] = useState<CreatorProfileData>(initialCreator);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);

  const shareUrl = `${siteUrl.replace(/\/+$/, "")}/${profile.username}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setSaveMessage(null);

    try {
      const res = await fetch("/api/creator/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: profile.username.trim().toLowerCase(),
          displayName: profile.displayName.trim(),
          bio: profile.bio.trim(),
          unitPriceInr: Number(profile.unitPriceInr),
          coverColor: profile.coverColor,
          socials: profile.socials,
          payoutUpi: profile.payoutUpi.trim(),
          payoutNotes: profile.payoutNotes.trim(),
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        creator?: CreatorProfileData;
      };

      if (!res.ok) {
        setSaveMessage({
          type: "error",
          text: data.error || "Could not save changes.",
        });
      } else {
        if (data.creator) setProfile(data.creator);
        setSaveMessage({ type: "ok", text: "Saved!" });
        router.refresh();
      }
    } catch {
      setSaveMessage({ type: "error", text: "Network error while saving." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
      {/* Top creator card */}
      <div className="flex flex-col gap-5 rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] p-6 sm:flex-row sm:items-center sm:justify-between dark:border-[#332920] dark:bg-[#1E1813]">
        <div className="flex items-center gap-4">
          <CreatorAvatar
            src={profile.avatarUrl}
            name={profile.displayName}
            sizeClass="h-14 w-14"
            textClass="text-lg"
          />
          <div className="min-w-0">
            <h1 className="truncate text-xl font-extrabold tracking-tight text-[#222222] dark:text-[#F5F4F0]">
              Hi, {formatDisplayName(profile.displayName.split(" ")[0])}
            </h1>
            <p className="truncate text-xs font-medium text-[#666666] dark:text-[#A9A69E]">
              {shareUrl}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF5EC] px-4 py-2 text-xs font-bold text-[#222222] ring-1 ring-inset ring-[#EDE0CE] transition-colors hover:bg-[#F2EFE7] dark:bg-[#14100D] dark:text-[#F5F4F0] dark:ring-[#332920]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy link
              </>
            )}
          </button>

          <Link
            href={`/${profile.username}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#A8541A] px-4 py-2 text-xs font-bold text-[#FFFFFF] transition-colors hover:bg-[#8F4513]"
          >
            View page
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>

          <button
            type="button"
            onClick={handleSignOut}
            disabled={signingOut}
            title="Sign out"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EDE0CE] px-3.5 py-2 text-xs font-semibold text-[#666666] transition-colors hover:text-[#222222] dark:border-[#332920] dark:text-[#A9A69E] dark:hover:text-[#F5F4F0]"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>

      {/* Simple 3-stat row */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] p-6 dark:border-[#332920] dark:bg-[#1E1813]">
          <p className="text-xs font-semibold text-[#666666] dark:text-[#A9A69E]">
            Supporters
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-[#222222] dark:text-[#F5F4F0]">
            {ledger.supportersCount}
          </p>
          <p className="mt-1 text-xs text-[#888888] dark:text-[#7D7A72]">
            {ledger.totalUnits} chais received
          </p>
        </div>

        <div className="rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] p-6 dark:border-[#332920] dark:bg-[#1E1813]">
          <p className="text-xs font-semibold text-[#666666] dark:text-[#A9A69E]">
            Total earned
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-[#222222] dark:text-[#F5F4F0]">
            {formatMoney(ledger.grossInrMinor, "INR")}
          </p>
          <p className="mt-1 text-xs text-[#888888] dark:text-[#7D7A72]">
            {ledger.feePercent > 0
              ? `${ledger.feePercent}% platform fee applied`
              : "0% platform fee"}
          </p>
        </div>

        <div className="rounded-3xl border border-[#E6CCB0] bg-[#FBF3E7] p-6 dark:border-[#4A3422] dark:bg-[#241B13]">
          <p className="text-xs font-semibold text-[#7A3B12] dark:text-[#F2B880]">
            Available for payout
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight text-[#222222] dark:text-[#FFFFFF]">
            {formatMoney(ledger.availableInrMinor, "INR")}
          </p>
          <p className="mt-1 text-xs text-[#7A3B12]/80 dark:text-[#F2B880]/80">
            Paid out so far: {formatMoney(ledger.paidOutInrMinor, "INR")}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-[#EDE0CE] pb-4 dark:border-[#332920]">
        {(
          [
            { key: "supporters", label: "Supporters", icon: Coffee },
            { key: "payouts", label: "Payouts & UPI", icon: Wallet },
            { key: "settings", label: "Page settings", icon: Settings },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setTab(item.key);
                setSaveMessage(null);
              }}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                active
                  ? "bg-[#222222] text-[#FFFFFF] dark:bg-[#D98A42] dark:text-[#1A130D]"
                  : "text-[#666666] hover:bg-[#FBF5EC] hover:text-[#222222] dark:text-[#A9A69E] dark:hover:bg-[#1E1813] dark:hover:text-[#F5F4F0]"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {tab === "supporters" ? (
          tips.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-[#DFDCD2] bg-[#FBF5EC] px-6 py-12 text-center dark:border-[#332920] dark:bg-[#1E1813]/60">
              <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#A8541A] text-[#FFFFFF]">
                <Coffee className="h-5 w-5" />
              </span>
              <p className="mt-3 text-base font-bold text-[#222222] dark:text-[#F5F4F0]">
                No supporters yet
              </p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-[#666666] dark:text-[#A9A69E]">
                Share your link in your bio, videos, or posts to get your first chai.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {tips.map((tip) => (
                <li
                  key={tip.id}
                  className="rounded-2xl border border-[#EDE0CE] bg-[#FFFFFF] p-5 dark:border-[#332920] dark:bg-[#1E1813]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-bold text-[#222222] dark:text-[#F5F4F0]">
                        {tip.supporterName || "Someone"}
                      </span>
                      <span className="rounded-full bg-[#FBF3E7] px-2.5 py-0.5 text-xs font-bold text-[#7A3B12] ring-1 ring-inset ring-[#E6CCB0] dark:bg-[#241B13] dark:text-[#F2B880] dark:ring-[#4A3422]">
                        {tip.units
                          ? `${tip.units} ${tip.units === 1 ? "chai" : "chais"} · `
                          : ""}
                        {formatMoney(tip.amount, tip.currency)}
                      </span>
                    </div>
                    <time className="text-xs text-[#888888] dark:text-[#7D7A72]">
                      {formatRelativeTime(tip.paidAt ?? tip.createdAt)}
                    </time>
                  </div>
                  {tip.message ? (
                    <p className="mt-2.5 text-sm leading-relaxed text-[#444444] dark:text-[#D6D3CB]">
                      {tip.message}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )
        ) : null}

        {tab === "payouts" ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSave}
              className="rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] p-6 lg:col-span-5 dark:border-[#332920] dark:bg-[#1E1813]"
            >
              <h2 className="text-base font-extrabold text-[#222222] dark:text-[#F5F4F0]">
                Where should we send payouts?
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#666666] dark:text-[#A9A69E]">
                Payments are collected safely on the platform and settled manually to your UPI ID.
              </p>

              <div className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="payout-upi"
                    className="block text-xs font-bold text-[#222222] dark:text-[#F5F4F0]"
                  >
                    UPI ID
                  </label>
                  <input
                    id="payout-upi"
                    type="text"
                    value={profile.payoutUpi}
                    onChange={(e) =>
                      setProfile((prev) => ({ ...prev, payoutUpi: e.target.value }))
                    }
                    placeholder="yourname@okaxis"
                    className="mt-1.5 w-full rounded-2xl border border-[#EDE0CE] bg-[#FBF5EC] px-4 py-2.5 text-sm text-[#222222] focus:border-[#222222] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#332920] dark:bg-[#14100D] dark:text-[#F5F4F0] dark:focus:border-[#D98A42]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="payout-notes"
                    className="block text-xs font-bold text-[#222222] dark:text-[#F5F4F0]"
                  >
                    Bank / payout note{" "}
                    <span className="font-normal text-[#888888]">(optional)</span>
                  </label>
                  <textarea
                    id="payout-notes"
                    rows={3}
                    value={profile.payoutNotes}
                    onChange={(e) =>
                      setProfile((prev) => ({
                        ...prev,
                        payoutNotes: e.target.value,
                      }))
                    }
                    placeholder="Account holder name or preferred payout note"
                    className="mt-1.5 w-full resize-none rounded-2xl border border-[#EDE0CE] bg-[#FBF5EC] px-4 py-2.5 text-sm text-[#222222] focus:border-[#222222] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#332920] dark:bg-[#14100D] dark:text-[#F5F4F0] dark:focus:border-[#D98A42]"
                  />
                </div>
              </div>

              {saveMessage ? (
                <p
                  className={`mt-4 text-xs font-semibold ${
                    saveMessage.type === "ok"
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {saveMessage.text}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={saving}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#A8541A] px-5 py-3 text-sm font-extrabold text-[#FFFFFF] hover:bg-[#8F4513] disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Save payout details
              </button>
            </form>

            <div className="rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] p-6 lg:col-span-7 dark:border-[#332920] dark:bg-[#1E1813]">
              <h2 className="text-base font-extrabold text-[#222222] dark:text-[#F5F4F0]">
                Payout history
              </h2>
              {payouts.length === 0 ? (
                <p className="mt-4 text-sm text-[#666666] dark:text-[#A9A69E]">
                  No payouts recorded yet. Once the platform settles your balance, transfers will appear here.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#EDE0CE] dark:divide-[#332920]">
                  {payouts.map((p) => (
                    <li
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3.5"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#222222] dark:text-[#F5F4F0]">
                          {formatMoney(p.amountMinor, "INR")}
                        </p>
                        {p.reference ? (
                          <p className="font-mono text-xs text-[#666666] dark:text-[#A9A69E]">
                            Ref: {p.reference}
                          </p>
                        ) : null}
                      </div>
                      <div className="text-right">
                        <span
                          className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            p.status === "paid"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                              : "bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                          }`}
                        >
                          {p.status === "paid" ? "Paid" : "Pending"}
                        </span>
                        <p className="mt-1 text-xs text-[#888888]">
                          {formatRelativeTime(p.paidAt ?? p.createdAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}

        {tab === "settings" ? (
          <form
            onSubmit={handleSave}
            className="max-w-2xl rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] p-6 sm:p-7 dark:border-[#332920] dark:bg-[#1E1813]"
          >
            <h2 className="text-base font-extrabold text-[#222222] dark:text-[#F5F4F0]">
              Edit your public page
            </h2>

            <div className="mt-5 space-y-4">
              <div>
                <span className="mb-2 block text-xs font-bold text-[#222222] dark:text-[#F5F4F0]">
                  Profile picture
                </span>
                <AvatarUploader
                  value={profile.avatarUrl}
                  displayName={profile.displayName}
                  onChange={(next) => {
                    setProfile((prev) => ({ ...prev, avatarUrl: next }));
                  }}
                />
              </div>

              <div>
                <span className="mb-2 block text-xs font-bold text-[#222222] dark:text-[#F5F4F0]">
                  Page banner
                </span>
                <BannerUploader
                  coverUrl={profile.coverUrl}
                  coverColor={profile.coverColor}
                  onChange={(next) => {
                    setProfile((prev) => ({ ...prev, coverUrl: next }));
                  }}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-[#222222] dark:text-[#F5F4F0]">
                    Display name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={profile.displayName}
                    onChange={(e) =>
                      setProfile((prev) => ({
                        ...prev,
                        displayName: e.target.value,
                      }))
                    }
                    className="mt-1.5 w-full rounded-2xl border border-[#EDE0CE] bg-[#FBF5EC] px-4 py-2.5 text-sm text-[#222222] focus:border-[#222222] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#332920] dark:bg-[#14100D] dark:text-[#F5F4F0]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#222222] dark:text-[#F5F4F0]">
                    Price per chai (₹)
                  </label>
                  <input
                    type="number"
                    min={siteConfig.unitPriceLimitsInr.min}
                    max={siteConfig.unitPriceLimitsInr.max}
                    required
                    value={profile.unitPriceInr}
                    onChange={(e) =>
                      setProfile((prev) => ({
                        ...prev,
                        unitPriceInr: Number(e.target.value),
                      }))
                    }
                    className="mt-1.5 w-full rounded-2xl border border-[#EDE0CE] bg-[#FBF5EC] px-4 py-2.5 text-sm text-[#222222] focus:border-[#222222] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#332920] dark:bg-[#14100D] dark:text-[#F5F4F0]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#222222] dark:text-[#F5F4F0]">
                  Bio
                </label>
                <textarea
                  rows={3}
                  maxLength={280}
                  value={profile.bio}
                  onChange={(e) =>
                    setProfile((prev) => ({ ...prev, bio: e.target.value }))
                  }
                  className="mt-1.5 w-full resize-none rounded-2xl border border-[#EDE0CE] bg-[#FBF5EC] px-4 py-2.5 text-sm text-[#222222] focus:border-[#222222] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#332920] dark:bg-[#14100D] dark:text-[#F5F4F0]"
                />
              </div>

              <div>
                <span className="block text-xs font-bold text-[#222222] dark:text-[#F5F4F0]">
                  Banner color
                </span>
                <div className="mt-2 flex flex-wrap gap-2.5">
                  {siteConfig.coverColors.map((swatch) => (
                    <button
                      key={swatch.value}
                      type="button"
                      title={swatch.label}
                      onClick={() =>
                        setProfile((prev) => ({
                          ...prev,
                          coverColor: swatch.value,
                        }))
                      }
                      className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-105 ${
                        profile.coverColor === swatch.value
                          ? "border-[#222222] ring-2 ring-[#C97A3E] dark:border-[#FFFFFF]"
                          : "border-transparent"
                      }`}
                      style={{ backgroundColor: swatch.value }}
                    />
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-2">
                {(
                  [
                    { key: "website", label: "Website", placeholder: "https://..." },
                    {
                      key: "instagram",
                      label: "Instagram",
                      placeholder: "https://instagram.com/...",
                    },
                    {
                      key: "youtube",
                      label: "YouTube",
                      placeholder: "https://youtube.com/...",
                    },
                    { key: "x", label: "X / Twitter", placeholder: "https://x.com/..." },
                  ] as const
                ).map((field) => (
                  <div key={field.key}>
                    <label className="block text-xs font-bold text-[#222222] dark:text-[#F5F4F0]">
                      {field.label}
                    </label>
                    <input
                      type="url"
                      value={profile.socials[field.key] ?? ""}
                      onChange={(e) =>
                        setProfile((prev) => ({
                          ...prev,
                          socials: {
                            ...prev.socials,
                            [field.key]: e.target.value,
                          },
                        }))
                      }
                      placeholder={field.placeholder}
                      className="mt-1.5 w-full rounded-2xl border border-[#EDE0CE] bg-[#FBF5EC] px-4 py-2.5 text-sm text-[#222222] focus:border-[#222222] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#332920] dark:bg-[#14100D] dark:text-[#F5F4F0]"
                    />
                  </div>
                ))}
              </div>
            </div>

            {saveMessage ? (
              <p
                className={`mt-4 text-xs font-semibold ${
                  saveMessage.type === "ok"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-red-600 dark:text-red-400"
                }`}
              >
                {saveMessage.text}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={saving}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-[#A8541A] px-6 py-3 text-sm font-extrabold text-[#FFFFFF] hover:bg-[#8F4513] disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save changes
            </button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
