import type { Metadata } from "next";
import Link from "next/link";
import { PolicyShell } from "@/components/PolicyShell";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `Privacy Policy — ${siteConfig.name}`,
  description: `How ${siteConfig.name} collects, uses, protects, and deletes information submitted with voluntary creator tips.`,
};

export default function PrivacyPage() {
  return (
    <PolicyShell
      title="Privacy Policy"
      description="We collect only the minimum information needed to record your voluntary tip, display an optional public note, and handle support requests."
      updatedAt="December 2026"
    >
      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          1. Information We Collect
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          When you send a voluntary tip on {siteConfig.name}, no account is required. Depending on
          what you choose to provide, we store:
        </p>
        <ul className="list-disc space-y-2 pl-5 leading-relaxed text-stone-700 dark:text-stone-300">
          <li>
            <strong className="font-medium text-stone-900 dark:text-stone-100">
              Display name (optional):
            </strong>{" "}
            shown on the public supporter wall (defaults to Anonymous if left blank).
          </li>
          <li>
            <strong className="font-medium text-stone-900 dark:text-stone-100">
              Email address (optional):
            </strong>{" "}
            stored strictly privately for payment receipts, duplicate-charge resolution, and
            support requests. Your email address is never displayed publicly or returned by
            public API endpoints.
          </li>
          <li>
            <strong className="font-medium text-stone-900 dark:text-stone-100">
              Message &amp; privacy preference (optional):
            </strong>{" "}
            your note and whether you chose to keep it private. Private notes are never shown on
            the public supporter wall or exposed in public API responses.
          </li>
          <li>
            <strong className="font-medium text-stone-900 dark:text-stone-100">
              Transaction metadata:
            </strong>{" "}
            tip amount, currency, unit count, payment status, payment method category (such as
            UPI, card, or netbanking), timestamps, and Razorpay Order/Payment IDs.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          2. Card, UPI &amp; Bank Details
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          All payment credentials—including card numbers, CVVs, UPI PINs, and netbanking
          logins—are collected and processed directly by{" "}
          <strong className="font-medium text-stone-900 dark:text-stone-100">Razorpay</strong>{" "}
          over encrypted HTTPS connections inside Razorpay&apos;s checkout interface.{" "}
          {siteConfig.name} never sees, processes, or stores sensitive financial credentials.
        </p>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          Please refer to Razorpay&apos;s own privacy policy at{" "}
          <a
            href="https://razorpay.com/privacy/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-amber-700 underline underline-offset-4 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
          >
            razorpay.com/privacy
          </a>{" "}
          for how Razorpay handles payment data.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          3. How Information Is Used
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 leading-relaxed text-stone-700 dark:text-stone-300">
          <li>To create and cryptographically verify payment orders with Razorpay.</li>
          <li>To display verified tips and non-private notes on the supporter wall.</li>
          <li>To send optional private creator notifications (e.g. Discord, Telegram, or email) when a tip succeeds.</li>
          <li>To respond to billing, refund, moderation, or privacy inquiries.</li>
        </ul>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          We do not sell, rent, or trade your personal information to advertisers or third-party
          data brokers.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          4. Cookies &amp; Local Preferences
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          Public visitors do not receive advertising or tracking cookies. Your browser may store
          your light/dark theme preference in local storage. An HTTP-only signed session cookie
          is set exclusively for the site administrator signing into the private dashboard.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          5. Data Retention &amp; Deletion Requests
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          Transaction records may be retained as reasonably necessary for accounting, tax,
          dispute handling, and compliance obligations under Indian law. However, you may request
          at any time that we:
        </p>
        <ul className="list-disc space-y-1.5 pl-5 leading-relaxed text-stone-700 dark:text-stone-300">
          <li>Hide or anonymize your display name and message from the public supporter wall.</li>
          <li>Mark a previously public message as private.</li>
          <li>Delete your optional contact email and personal note from our database.</li>
        </ul>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          To make a request, email{" "}
          <a
            href={`mailto:${siteConfig.email}`}
            className="text-amber-700 underline underline-offset-4 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
          >
            {siteConfig.email}
          </a>{" "}
          with your Razorpay Payment ID or the email address used during checkout. See also our{" "}
          <Link
            href="/contact"
            className="text-amber-700 underline underline-offset-4 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
          >
            Contact page
          </Link>
          .
        </p>
      </section>
    </PolicyShell>
  );
}
