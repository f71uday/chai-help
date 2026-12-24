import type { Metadata } from "next";
import Link from "next/link";
import { PolicyShell } from "@/components/PolicyShell";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "About",
  description: `Learn about ${siteConfig.name} — a simple, friendly platform for anyone to accept voluntary support from their audience.`,
};

export default function AboutPage() {
  return (
    <PolicyShell
      title={`About ${siteConfig.name}`}
      description="A simple, welcoming way for anyone — creators, writers, artists, teachers, builders, and storytellers — to accept voluntary support."
      updatedAt="December 2026"
    >
      <section>
        <h2>What {siteConfig.name} is</h2>
        <p>
          {siteConfig.name} makes it effortless for independent creators to receive a small,
          one-time tip of appreciation from the people who enjoy their work. Every creator gets
          a clean personal page (like <code>/yourname</code>) they can share anywhere.
        </p>
      </section>

      <section>
        <h2>How it works</h2>
        <ul>
          <li>Creators sign in with Google, claim a username, and set their chai price.</li>
          <li>
            Supporters choose how many chais to send, optionally leave their name and a kind
            note, and pay in seconds with no account required.
          </li>
          <li>
            Every payment is processed securely through <strong>Razorpay</strong> (UPI, Indian
            debit/credit cards, and netbanking) and recorded in the creator&apos;s balance
            ledger for settlement.
          </li>
        </ul>
      </section>

      <section>
        <h2>Nature of support</h2>
        <p>
          Payments made on {siteConfig.name} are{" "}
          <strong>voluntary creator support / tips</strong>. They are not charitable
          contributions, are not tax-deductible, and do not purchase goods, subscriptions, or
          guaranteed deliverables unless a creator explicitly states otherwise outside this
          platform.
        </p>
      </section>

      <section>
        <h2>Need help?</h2>
        <p>
          Visit our <Link href="/contact">Contact page</Link> or review our{" "}
          <Link href="/terms">Terms</Link>, <Link href="/privacy">Privacy Policy</Link>, and{" "}
          <Link href="/refund">Refund Policy</Link>.
        </p>
      </section>
    </PolicyShell>
  );
}
