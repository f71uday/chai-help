import React from "react";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { getCurrentCreator } from "@/lib/creator-auth";
import { ThemeToggle } from "./ThemeToggle";
import { CreatorAvatar } from "./CreatorAvatar";

export function ChaiCupMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M8.75 4.75C8.75 3.7 9.6 3.3 9.6 2.25"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M12.75 4.75C12.75 3.7 13.6 3.3 13.6 2.25"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <path
        d="M4.75 8.5H16.25V14.25C16.25 17.15 13.9 19.5 11 19.5H10C7.1 19.5 4.75 17.15 4.75 14.25V8.5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M16.25 10.25H18C19.38 10.25 20.5 11.37 20.5 12.75C20.5 14.13 19.38 15.25 18 15.25H16.15"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.5 12.25H13.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        opacity="0.6"
      />
    </svg>
  );
}

export async function Navbar() {
  const creator = await getCurrentCreator().catch(() => null);

  return (
    <header className="sticky top-0 z-40 border-b border-[#EDE0CE] bg-[#FFFFFF]/90 backdrop-blur-md dark:border-[#332920] dark:bg-[#14100D]/90">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          id="nav-brand-link"
          href="/"
          className="inline-flex items-center gap-2.5 rounded-full py-1 pr-2 text-[#222222] transition-opacity hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#222222]/25 dark:text-[#F5F4F0] dark:focus-visible:ring-[#D98A42]/50"
        >
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#A8541A] text-[#FFFFFF] shadow-xs">
            <ChaiCupMark className="h-5 w-5" />
          </span>
          <span className="text-[15px] font-bold tracking-tight">
            {siteConfig.name}
          </span>
        </Link>

        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-2 sm:gap-2.5"
        >
          {creator ? (
            <>
              <Link
                id="nav-dashboard-link"
                href={creator.username ? "/dashboard" : "/onboarding"}
                className="inline-flex items-center gap-2 rounded-full bg-[#A8541A] px-4 py-2 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#8F4513] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#222222]/30"
              >
                <CreatorAvatar
                  src={creator.avatarUrl}
                  name={creator.displayName}
                  sizeClass="h-5 w-5"
                  textClass="text-[10px]"
                  fallbackClassName="bg-[#FFFFFF]/25 text-[#FFFFFF]"
                />
                <span>Dashboard</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                id="nav-login-link"
                href="/login"
                className="rounded-full px-3.5 py-2 text-sm font-semibold text-[#222222] transition-colors hover:bg-[#F4F2ED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#222222]/20 dark:text-[#F5F4F0] dark:hover:bg-[#1E1813]"
              >
                Log in
              </Link>
              <Link
                id="nav-signup-link"
                href="/login"
                className="rounded-full bg-[#A8541A] px-4 py-2 text-sm font-bold text-[#FFFFFF] transition-colors hover:bg-[#8F4513] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#222222]/30"
              >
                Sign up
              </Link>
            </>
          )}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
