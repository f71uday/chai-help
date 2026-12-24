import type { Metadata } from "next";
import Link from "next/link";
import { PolicyShell } from "@/components/PolicyShell";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `About — ${siteConfig.name}`,
  description: `Learn about ${siteConfig.creatorName}, the open-source software and developer tools supported by ${siteConfig.name}, and how voluntary tips are processed.`,
};

export default function AboutPage() {
  return (
    <PolicyShell
      title={`About ${siteConfig.name}`}
      description={`A simple, direct tip jar by ${siteConfig.creatorName} (${siteConfig.handle}) to support independent software development and open-source maintenance.`}
      updatedAt="December 2026"
    >
      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          Who is behind this site
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          Hi, I&apos;m <strong className="font-medium text-stone-900 dark:text-stone-100">{siteConfig.creatorName}</strong>{" "}
          (<span className="font-mono text-sm">{siteConfig.handle}</span>), an{" "}
          {siteConfig.role.toLowerCase()} based in {siteConfig.location}.
        </p>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          {siteConfig.bio}
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          What tips support
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          Every {siteConfig.unit.singular} sent through {siteConfig.name} is a voluntary, one-time
          tip of appreciation for freely available software work. Support helps cover:
        </p>
        <ul className="list-disc space-y-2 pl-5 leading-relaxed text-stone-700 dark:text-stone-300">
          <li>Time spent fixing bugs, reviewing pull requests, and shipping new releases.</li>
          <li>Hosting, domain renewals, CI compute, and small test infrastructure costs.</li>
          <li>Writing technical guides, examples, and clear documentation for developers.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          Nature of support
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          Payments made on {siteConfig.name} are{" "}
          <strong className="font-medium text-stone-900 dark:text-stone-100">
            voluntary personal creator tips
          </strong>{" "}
          for software and open-source work. They are not charitable contributions, are not
          tax-deductible, and do not entitle the supporter to exclusive goods, services, or
          priority commercial SLAs.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          How payment processing works
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          All checkout transactions are securely processed by{" "}
          <strong className="font-medium text-stone-900 dark:text-stone-100">Razorpay</strong>.
          You can send a tip using UPI, Indian debit or credit cards, or netbanking (and
          international cards when enabled). No account or sign-up is required, and sensitive
          payment credentials are handled directly by Razorpay and never touch or reside on our
          servers.
        </p>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          Once a payment is verified server-side, your optional display name, amount, and public
          note (unless marked private) appear on the supporter wall on the{" "}
          <Link
            href="/"
            className="text-amber-700 underline underline-offset-4 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
          >
            home page
          </Link>
          .
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          Find my work
        </h2>
        <div className="flex flex-wrap gap-3 pt-1">
          {siteConfig.socials.github && (
            <a
              href={siteConfig.socials.github}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-[#E7E0D5] bg-white px-3.5 py-2 text-sm font-medium text-stone-800 no-underline! transition-colors hover:border-amber-700/40 hover:text-amber-800 dark:border-[#2E2A25] dark:bg-[#1C1A17] dark:text-stone-200 dark:hover:border-amber-500/40 dark:hover:text-amber-400"
            >
              GitHub
            </a>
          )}
          {siteConfig.socials.x && (
            <a
              href={siteConfig.socials.x}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-[#E7E0D5] bg-white px-3.5 py-2 text-sm font-medium text-stone-800 no-underline! transition-colors hover:border-amber-700/40 hover:text-amber-800 dark:border-[#2E2A25] dark:bg-[#1C1A17] dark:text-stone-200 dark:hover:border-amber-500/40 dark:hover:text-amber-400"
            >
              X (Twitter)
            </a>
          )}
          {siteConfig.socials.website && (
            <a
              href={siteConfig.socials.website}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-[#E7E0D5] bg-white px-3.5 py-2 text-sm font-medium text-stone-800 no-underline! transition-colors hover:border-amber-700/40 hover:text-amber-800 dark:border-[#2E2A25] dark:bg-[#1C1A17] dark:text-stone-200 dark:hover:border-amber-500/40 dark:hover:text-amber-400"
            >
              Website
            </a>
          )}
          <Link
            href="/contact"
            className="rounded-lg border border-[#E7E0D5] bg-white px-3.5 py-2 text-sm font-medium text-stone-800 no-underline! transition-colors hover:border-amber-700/40 hover:text-amber-800 dark:border-[#2E2A25] dark:bg-[#1C1A17] dark:text-stone-200 dark:hover:border-amber-500/40 dark:hover:text-amber-400"
          >
            Contact
          </Link>
        </div>
      </section>
    </PolicyShell>
  );
}
