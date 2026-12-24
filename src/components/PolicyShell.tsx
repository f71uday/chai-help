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
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#666666] transition-colors hover:text-[#222222] dark:text-[#A9A69E] dark:hover:text-[#D98A42]"
      >
        <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        Back home
      </Link>

      <header className="mt-8 border-b border-[#EDE0CE] pb-8 dark:border-[#332920]">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#222222] sm:text-4xl dark:text-[#F5F4F0]">
          {title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-[#666666] dark:text-[#A9A69E]">
          {description}
        </p>
        {updatedAt ? (
          <p className="mt-4 font-mono text-xs text-[#888888] dark:text-[#7D7A72]">
            Last updated: {updatedAt}
          </p>
        ) : null}
      </header>

      <div className="mt-8 space-y-6 text-[15px] leading-7 text-[#444444] dark:text-[#D6D3CB] [&_a]:font-semibold [&_a]:text-[#222222] [&_a]:underline [&_a]:decoration-[#C97A3E] [&_a]:decoration-2 [&_a]:underline-offset-4 dark:[&_a]:text-[#D98A42] [&_code]:rounded [&_code]:bg-[#FBF5EC] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[13px] dark:[&_code]:bg-[#25241F] [&_h2]:pt-4 [&_h2]:text-lg [&_h2]:font-extrabold [&_h2]:tracking-tight [&_h2]:text-[#222222] dark:[&_h2]:text-[#F5F4F0] [&_h3]:pt-2 [&_h3]:text-base [&_h3]:font-bold [&_h3]:text-[#222222] dark:[&_h3]:text-[#F5F4F0] [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-5 [&_section]:space-y-3 [&_strong]:font-bold [&_strong]:text-[#222222] dark:[&_strong]:text-[#F5F4F0] [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        {children}
      </div>
    </article>
  );
}
