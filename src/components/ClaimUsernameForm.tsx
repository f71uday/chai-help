"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

interface ClaimUsernameFormProps {
  signedIn?: boolean;
  hasUsername?: boolean;
}

export function ClaimUsernameForm({
  signedIn = false,
  hasUsername = false,
}: ClaimUsernameFormProps) {
  const router = useRouter();
  const [handle, setHandle] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = handle
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "")
      .slice(0, 30);

    if (signedIn) {
      if (hasUsername) {
        router.push("/dashboard");
      } else {
        router.push(
          cleaned
            ? `/onboarding?claim=${encodeURIComponent(cleaned)}`
            : "/onboarding"
        );
      }
      return;
    }

    router.push(
      cleaned ? `/login?claim=${encodeURIComponent(cleaned)}` : "/login"
    );
  }

  return (
    <form
      id="claim-username-form"
      onSubmit={handleSubmit}
      className="mx-auto flex w-full max-w-lg flex-col gap-2.5 rounded-full border border-[#E5E2D9] bg-[#FFFFFF] p-2 shadow-sm shadow-black/[0.04] sm:flex-row sm:items-center dark:border-[#332920] dark:bg-[#1E1813] dark:shadow-none"
    >
      <div className="flex flex-1 items-center pl-4 pr-2">
        <span className="select-none text-sm font-semibold text-[#666666] sm:text-[15px] dark:text-[#A9A69E]">
          buymeachai/
        </span>
        <label htmlFor="claim-username-input" className="sr-only">
          Choose your username
        </label>
        <input
          id="claim-username-input"
          type="text"
          value={handle}
          onChange={(e) => setHandle(e.target.value)}
          placeholder="yourname"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent py-2.5 text-sm font-semibold text-[#222222] placeholder:font-normal placeholder:text-[#A8A59E] focus:outline-none sm:text-[15px] dark:text-[#F5F4F0] dark:placeholder:text-[#66635C]"
        />
      </div>

      <button
        id="claim-username-submit"
        type="submit"
        className="shrink-0 rounded-full bg-[#A8541A] px-6 py-3 text-sm font-bold text-[#FFFFFF] transition-transform hover:bg-[#8F4513] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#222222]/30"
      >
        Start my page
      </button>
    </form>
  );
}
