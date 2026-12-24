import React from "react";
import Link from "next/link";
import { siteConfig } from "@/config/site";

const POLICY_LINKS = [
  { id: "footer-about-link", href: "/about", label: "About" },
  { id: "footer-contact-link", href: "/contact", label: "Contact" },
  { id: "footer-terms-link", href: "/terms", label: "Terms" },
  { id: "footer-privacy-link", href: "/privacy", label: "Privacy" },
  { id: "footer-refund-link", href: "/refund", label: "Refund Policy" },
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-[#E7E0D5] bg-[#FAF7F2] dark:border-[#2E2A25] dark:bg-[#12110F]">
      <div className="mx-auto flex max-w-5xl flex-col gap-5 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="text-sm font-medium text-[#1C1917] dark:text-[#F5EFE6]">
            {siteConfig.creatorName}
          </p>
          <p className="text-xs text-[#78716C] dark:text-[#8C857D]">
            © {year} · Voluntary creator support processed securely via Razorpay.
          </p>
        </div>

        <nav
          aria-label="Footer policy links"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#57534E] dark:text-[#A8A29E]"
        >
          {POLICY_LINKS.map((item) => (
            <Link
              key={item.href}
              id={item.id}
              href={item.href}
              className="transition-colors hover:text-[#B45309] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]/40 dark:hover:text-[#F59E0B]"
            >
              {item.label}
            </Link>
          ))}
          <Link
            id="footer-admin-link"
            href="/admin"
            className="text-[#78716C] transition-colors hover:text-[#1C1917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]/40 dark:text-[#78716C] dark:hover:text-[#F5EFE6]"
          >
            Admin
          </Link>
        </nav>
      </div>
    </footer>
  );
}
