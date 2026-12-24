import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export interface PolicyShellProps {
  title: string;
  description: string;
  updatedAt?: string;
  children: React.ReactNode;
}

export function PolicyShell({ title, description, updatedAt, children }: PolicyShellProps) {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <Link
        id="policy-back-home"
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#57534E] transition-colors hover:text-[#B45309] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]/40 dark:text-[#A8A29E] dark:hover:text-[#F59E0B]"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        Back to support page
      </Link>

      <header className="mt-8 border-b border-[#E7E0D5] pb-8 dark:border-[#2E2A25]">
        <h1 className="text-3xl font-semibold tracking-tight text-[#1C1917] sm:text-4xl dark:text-[#F5EFE6]">
          {title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
          {description}
        </p>
        {updatedAt ? (
          <p className="mt-4 font-mono text-xs text-[#78716C] dark:text-[#8C857D]">
            Last updated: {updatedAt}
          </p>
        ) : null}
      </header>

      <div className="mt-8 space-y-6 text-[15px] leading-7 text-[#3A3530] dark:text-[#D6D0C7] [&_a]:font-medium [&_a]:text-[#B45309] [&_a]:underline [&_a]:decoration-[#B45309]/35 [&_a]:underline-offset-4 hover:[&_a]:decoration-[#B45309] dark:[&_a]:text-[#F59E0B] dark:[&_a]:decoration-[#F59E0B]/35 [&_code]:rounded [&_code]:bg-[#F3EDE3] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[13px] dark:[&_code]:bg-[#25221E] [&_h2]:pt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-[#1C1917] dark:[&_h2]:text-[#F5EFE6] [&_h3]:pt-2 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-[#1C1917] dark:[&_h3]:text-[#F5EFE6] [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_section]:space-y-3 [&_strong]:font-semibold [&_strong]:text-[#1C1917] dark:[&_strong]:text-[#F5EFE6] [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        {children}
      </div>
    </article>
  );
}
