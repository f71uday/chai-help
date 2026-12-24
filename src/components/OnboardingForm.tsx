"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { siteConfig } from "@/config/site";
import { AvatarUploader } from "./AvatarUploader";

interface OnboardingFormProps {
  initialClaim?: string;
  initialDisplayName: string;
  avatarUrl: string | null;
}

export function OnboardingForm({
  initialClaim = "",
  initialDisplayName,
  avatarUrl: initialAvatarUrl,
}: OnboardingFormProps) {
  const router = useRouter();
  const [username, setUsername] = useState(initialClaim);
  const [displayName, setDisplayName] = useState(initialDisplayName);
  const [bio, setBio] = useState("");
  const [unitPriceInr, setUnitPriceInr] = useState(50);
  const [coverColor, setCoverColor] = useState("#D4A373");
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);

  const [checking, setChecking] = useState(false);
  const [availability, setAvailability] = useState<{
    available: boolean;
    reason?: string;
  } | null>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const cleaned = username.trim().toLowerCase();
    if (cleaned.length < 3) {
      setAvailability(null);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setChecking(true);
      try {
        const res = await fetch(
          `/api/creator/check-username?u=${encodeURIComponent(cleaned)}`,
          { signal: controller.signal }
        );
        const data = (await res.json()) as {
          available: boolean;
          reason?: string;
        };
        setAvailability({ available: data.available, reason: data.reason });
      } catch {
        // Ignore aborts
      } finally {
        setChecking(false);
      }
    }, 300);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [username]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const res = await fetch("/api/creator/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          displayName: displayName.trim(),
          bio: bio.trim(),
          unitPriceInr: Number(unitPriceInr),
          coverColor,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not save your page. Please try again.");
        setSaving(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] p-6 shadow-sm shadow-black/[0.04] sm:p-8 dark:border-[#332920] dark:bg-[#1E1813] dark:shadow-none"
    >
      <div className="space-y-4 pb-6 border-b border-[#EDE0CE] dark:border-[#332920]">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[#222222] dark:text-[#F5F4F0]">
            Complete your page
          </h1>
          <p className="text-xs text-[#666666] dark:text-[#A9A69E]">
            Takes less than 30 seconds — you can change any of this later.
          </p>
        </div>

        <AvatarUploader
          value={avatarUrl}
          displayName={displayName || initialDisplayName}
          onChange={(next) => {
            setAvatarUrl(next);
          }}
        />
      </div>

      <div className="mt-6 space-y-5">
        <div>
          <label
            htmlFor="onboarding-username"
            className="block text-sm font-bold text-[#222222] dark:text-[#F5F4F0]"
          >
            Your page link
          </label>
          <div className="mt-1.5 flex items-center rounded-2xl border border-[#EDE0CE] bg-[#FBF5EC] px-4 focus-within:border-[#222222] focus-within:bg-[#FFFFFF] dark:border-[#332920] dark:bg-[#14100D] dark:focus-within:border-[#D98A42]">
            <span className="select-none text-sm font-semibold text-[#888888]">
              buymeachai/
            </span>
            <input
              id="onboarding-username"
              type="text"
              required
              minLength={3}
              maxLength={30}
              value={username}
              onChange={(e) =>
                setUsername(
                  e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "")
                )
              }
              placeholder="yourname"
              className="min-w-0 flex-1 bg-transparent py-3 text-sm font-bold text-[#222222] focus:outline-none dark:text-[#F5F4F0]"
            />
            {checking ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#888888]" />
            ) : availability ? (
              availability.available ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <X className="h-4 w-4 text-red-500" />
              )
            ) : null}
          </div>
          {availability && !availability.available && availability.reason ? (
            <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">
              {availability.reason}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="onboarding-displayname"
            className="block text-sm font-bold text-[#222222] dark:text-[#F5F4F0]"
          >
            Name
          </label>
          <input
            id="onboarding-displayname"
            type="text"
            required
            maxLength={60}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your name or project"
            className="mt-1.5 w-full rounded-2xl border border-[#EDE0CE] bg-[#FBF5EC] px-4 py-3 text-sm text-[#222222] focus:border-[#222222] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#332920] dark:bg-[#14100D] dark:text-[#F5F4F0] dark:focus:border-[#D98A42]"
          />
        </div>

        <div>
          <label
            htmlFor="onboarding-bio"
            className="block text-sm font-bold text-[#222222] dark:text-[#F5F4F0]"
          >
            About <span className="font-normal text-[#888888]">(optional)</span>
          </label>
          <textarea
            id="onboarding-bio"
            rows={3}
            maxLength={280}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="What do you create or share? Let people know what their support helps you make."
            className="mt-1.5 w-full resize-none rounded-2xl border border-[#EDE0CE] bg-[#FBF5EC] px-4 py-3 text-sm text-[#222222] focus:border-[#222222] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#332920] dark:bg-[#14100D] dark:text-[#F5F4F0] dark:focus:border-[#D98A42]"
          />
        </div>

        <div>
          <span className="block text-sm font-bold text-[#222222] dark:text-[#F5F4F0]">
            Price per chai
          </span>
          <div className="mt-2 flex flex-wrap gap-2">
            {[25, 50, 100, 200].map((price) => (
              <button
                key={price}
                type="button"
                onClick={() => setUnitPriceInr(price)}
                className={`rounded-full px-4 py-2 text-sm font-bold transition-colors ${
                  unitPriceInr === price
                    ? "bg-[#222222] text-[#FFFFFF] dark:bg-[#D98A42] dark:text-[#1A130D]"
                    : "bg-[#FBF5EC] text-[#444444] ring-1 ring-inset ring-[#EDE0CE] hover:text-[#222222] dark:bg-[#14100D] dark:text-[#D6D3CB] dark:ring-[#332920]"
                }`}
              >
                ₹{price}
              </button>
            ))}
          </div>
        </div>

        <div>
          <span className="block text-sm font-bold text-[#222222] dark:text-[#F5F4F0]">
            Banner color
          </span>
          <div className="mt-2 flex flex-wrap gap-2.5">
            {siteConfig.coverColors.map((swatch) => (
              <button
                key={swatch.value}
                type="button"
                title={swatch.label}
                aria-label={swatch.label}
                aria-pressed={coverColor === swatch.value}
                onClick={() => setCoverColor(swatch.value)}
                className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-105 ${
                  coverColor === swatch.value
                    ? "border-[#222222] ring-2 ring-[#C97A3E] dark:border-[#FFFFFF]"
                    : "border-transparent"
                }`}
                style={{ backgroundColor: swatch.value }}
              />
            ))}
          </div>
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-5 rounded-2xl bg-[#FEF2F2] px-4 py-3 text-xs font-medium text-[#991B1B] dark:bg-[#2A1515] dark:text-[#FCA5A5]"
        >
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={saving || (availability !== null && !availability.available)}
        className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#A8541A] px-6 py-3.5 text-sm font-extrabold text-[#FFFFFF] transition-colors hover:bg-[#8F4513] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {saving ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Launching your page...
          </>
        ) : (
          "Launch my page"
        )}
      </button>
    </form>
  );
}
