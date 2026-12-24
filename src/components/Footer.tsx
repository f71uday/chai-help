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
    <footer className="mt-auto border-t border-[#EDE0CE] bg-[#FBF5EC] dark:border-[#332920] dark:bg-[#14100D]">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-7 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p className="text-xs text-[#666666] dark:text-[#8C8980]">
          © {year} {siteConfig.name} · Voluntary support processed securely via Razorpay.
        </p>

        <nav
          aria-label="Footer policy links"
          className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#666666] dark:text-[#A9A69E]"
        >
          {POLICY_LINKS.map((item) => (
            <Link
              key={item.href}
              id={item.id}
              href={item.href}
              className="transition-colors hover:text-[#222222] dark:hover:text-[#D98A42]"
            >
              {item.label}
            </Link>
          ))}
          <Link
            id="footer-admin-link"
            href="/admin"
            className="text-[#888888] transition-colors hover:text-[#222222] dark:text-[#7D7A72] dark:hover:text-[#F5F4F0]"
          >
            Admin
          </Link>
        </nav>
      </div>
    </footer>
  );
}
