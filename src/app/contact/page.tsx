import type { Metadata } from "next";
import { Mail, MapPin, Clock, Globe } from "lucide-react";
import { PolicyShell } from "@/components/PolicyShell";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `Contact — ${siteConfig.name}`,
  description: `Contact ${siteConfig.creatorName} for payment queries, privacy requests, or general questions regarding ${siteConfig.name}.`,
};

export default function ContactPage() {
  return (
    <PolicyShell
      title="Contact"
      description="Questions about a payment, a privacy or deletion request, or just want to say hello? Reach out directly below."
      updatedAt="December 2026"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-[#E7E0D5] bg-white p-5 dark:border-[#2E2A25] dark:bg-[#1C1A17]">
          <div className="flex items-center gap-2 text-sm font-medium text-stone-900 dark:text-stone-100">
            <Mail className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            Support Email
          </div>
          <a
            href={`mailto:${siteConfig.email}`}
            className="mt-2 block break-all font-mono text-sm text-amber-700 underline underline-offset-4 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
          >
            {siteConfig.email}
          </a>
          <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
            For payment issues, please include your Razorpay Payment ID.
          </p>
        </div>

        <div className="rounded-xl border border-[#E7E0D5] bg-white p-5 dark:border-[#2E2A25] dark:bg-[#1C1A17]">
          <div className="flex items-center gap-2 text-sm font-medium text-stone-900 dark:text-stone-100">
            <MapPin className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            Location
          </div>
          <p className="mt-2 text-sm text-stone-700 dark:text-stone-300">{siteConfig.location}</p>
          <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
            Operating time zone: IST (UTC+5:30)
          </p>
        </div>

        <div className="rounded-xl border border-[#E7E0D5] bg-white p-5 dark:border-[#2E2A25] dark:bg-[#1C1A17]">
          <div className="flex items-center gap-2 text-sm font-medium text-stone-900 dark:text-stone-100">
            <Clock className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            Response Window
          </div>
          <p className="mt-2 text-sm text-stone-700 dark:text-stone-300">
            Within 2 business days
          </p>
          <p className="mt-1.5 text-xs text-stone-500 dark:text-stone-400">
            Monday to Friday, excluding Indian public holidays.
          </p>
        </div>

        <div className="rounded-xl border border-[#E7E0D5] bg-white p-5 dark:border-[#2E2A25] dark:bg-[#1C1A17]">
          <div className="flex items-center gap-2 text-sm font-medium text-stone-900 dark:text-stone-100">
            <Globe className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
            Profiles &amp; Links
          </div>
          <div className="mt-2 flex flex-wrap gap-3 text-sm">
            {siteConfig.socials.github && (
              <a
                href={siteConfig.socials.github}
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-700 underline underline-offset-4 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
              >
                GitHub
              </a>
            )}
            {siteConfig.socials.x && (
              <a
                href={siteConfig.socials.x}
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-700 underline underline-offset-4 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
              >
                X
              </a>
            )}
            {siteConfig.socials.website && (
              <a
                href={siteConfig.socials.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-700 underline underline-offset-4 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
              >
                Website
              </a>
            )}
          </div>
        </div>
      </div>

      <section className="space-y-3 rounded-xl border border-amber-700/20 bg-amber-50/70 p-5 dark:border-amber-500/25 dark:bg-amber-950/20">
        <h2 className="text-base font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          Operator / Individual Notice
        </h2>
        <p className="text-sm leading-relaxed text-stone-700 dark:text-stone-300">
          <strong className="font-medium text-stone-900 dark:text-stone-100">
            Operated by:
          </strong>{" "}
          {siteConfig.creatorName} (Individual / Indie Developer, unregistered sole creator)
          <br />
          <strong className="font-medium text-stone-900 dark:text-stone-100">
            Operating City:
          </strong>{" "}
          {siteConfig.location}
          <br />
          <strong className="font-medium text-stone-900 dark:text-stone-100">
            Contact Email:
          </strong>{" "}
          {siteConfig.email}
        </p>
        <p className="text-xs leading-relaxed text-stone-600 dark:text-stone-400">
          Placeholder notice: update your legal name, operating city, support email, and social
          links in <code className="font-mono text-[11px]">src/config/site.ts</code> before
          submitting your site for Razorpay KYC review.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          What to include for payment queries
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          If you experienced a duplicate charge, failed deduction, or need a note hidden or
          removed from the supporter wall, email{" "}
          <a
            href={`mailto:${siteConfig.email}`}
            className="text-amber-700 underline underline-offset-4 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
          >
            {siteConfig.email}
          </a>{" "}
          with:
        </p>
        <ul className="list-disc space-y-1.5 pl-5 leading-relaxed text-stone-700 dark:text-stone-300">
          <li>The approximate date and amount of the payment.</li>
          <li>
            Your Razorpay Payment ID (starts with{" "}
            <code className="font-mono text-xs">pay_</code>) or Order ID (
            <code className="font-mono text-xs">order_</code>).
          </li>
          <li>A brief description of your request.</li>
        </ul>
      </section>
    </PolicyShell>
  );
}
