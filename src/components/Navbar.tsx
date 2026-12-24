import React from "react";
import Link from "next/link";
import { siteConfig } from "@/config/site";
import { ThemeToggle } from "./ThemeToggle";

function ChaiCupMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle geometric steam */}
      <path
        d="M9 4.5C9 3.6 9.8 3.2 9.8 2.25"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M13 4.5C13 3.6 13.8 3.2 13.8 2.25"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Ceramic/kulhad-inspired cup silhouette */}
      <path
        d="M5 8.5H16.5V14.25C16.5 17.1495 14.1495 19.5 11.25 19.5H10.25C7.35051 19.5 5 17.1495 5 14.25V8.5Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {/* Handle */}
      <path
        d="M16.5 10.25H18.25C19.6307 10.25 20.75 11.3693 20.75 12.75C20.75 14.1307 19.6307 15.25 18.25 15.25H16.4"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Chai liquid line */}
      <path
        d="M7.5 11.75H14"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        opacity="0.55"
      />
    </svg>
  );
}

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#E7E0D5]/85 bg-[#FAF7F2]/90 backdrop-blur-md dark:border-[#2E2A25]/85 dark:bg-[#12110F]/90">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
        <Link
          id="nav-brand-link"
          href="/"
          className="group inline-flex items-center gap-2.5 rounded-lg py-1 pr-2 text-[#1C1917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]/40 dark:text-[#F5EFE6] dark:focus-visible:ring-[#F59E0B]/40"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7E0D5] bg-[#FFFFFF] text-[#B45309] transition-colors group-hover:border-[#B45309]/40 dark:border-[#2E2A25] dark:bg-[#1C1A17] dark:text-[#F59E0B] dark:group-hover:border-[#F59E0B]/40">
            <ChaiCupMark className="h-[18px] w-[18px]" />
          </span>
          <span className="text-[15px] font-semibold tracking-tight">{siteConfig.name}</span>
        </Link>

        <nav aria-label="Primary navigation" className="flex items-center gap-1 sm:gap-2">
          <Link
            id="nav-about-link"
            href="/about"
            className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-[#57534E] transition-colors hover:bg-[#F3EDE3] hover:text-[#1C1917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]/40 dark:text-[#A8A29E] dark:hover:bg-[#1C1A17] dark:hover:text-[#F5EFE6]"
          >
            About
          </Link>
          <Link
            id="nav-contact-link"
            href="/contact"
            className="rounded-lg px-2.5 py-1.5 text-sm font-medium text-[#57534E] transition-colors hover:bg-[#F3EDE3] hover:text-[#1C1917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]/40 dark:text-[#A8A29E] dark:hover:bg-[#1C1A17] dark:hover:text-[#F5EFE6]"
          >
            Contact
          </Link>
          <div className="ml-1.5 pl-1.5 border-l border-[#E7E0D5] dark:border-[#2E2A25]">
            <ThemeToggle />
          </div>
        </nav>
      </div>
    </header>
  );
}
