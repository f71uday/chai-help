import type { Metadata } from "next";
import Link from "next/link";
import { PolicyShell } from "@/components/PolicyShell";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `Terms of Service — ${siteConfig.name}`,
  description: `Terms governing voluntary creator tips and use of ${siteConfig.name}, operated by ${siteConfig.creatorName}.`,
};

export default function TermsPage() {
  return (
    <PolicyShell
      title="Terms of Service"
      description={`Please read these terms before using ${siteConfig.name} to send a voluntary tip to ${siteConfig.creatorName}.`}
      updatedAt="December 2026"
    >
      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          1. Nature of Voluntary Support
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          {siteConfig.name} lets visitors send voluntary, one-time personal tips to support the
          software engineering, technical writing, and open-source maintenance work of{" "}
          {siteConfig.creatorName}.
        </p>
        <ul className="list-disc space-y-2 pl-5 leading-relaxed text-stone-700 dark:text-stone-300">
          <li>
            Tips are <strong className="font-medium text-stone-900 dark:text-stone-100">not</strong>{" "}
            payments for goods, digital downloads, subscriptions, consulting hours, or guaranteed
            feature requests.
          </li>
          <li>
            Tips are one-time transactions with no recurring charges or automatic renewals.
          </li>
          <li>
            Tips are voluntary creator support and are not charitable contributions or eligible
            for tax deductions.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          2. Payments &amp; Currency Conversion
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          Payments are processed by Razorpay Software Private Limited. When international card
          acceptance is disabled, amounts displayed in USD are converted to an equivalent INR
          amount before checkout; the exact INR charge amount is displayed clearly prior to
          confirming payment. Your bank or card issuer may apply separate FX or processing fees.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          3. Public Notes &amp; Acceptable Use
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          Supporters may optionally submit a display name and short message with a tip. By
          submitting a message without selecting the privacy option, you agree that it may be
          displayed publicly on the supporter wall. You agree not to submit content that is:
        </p>
        <ul className="list-disc space-y-1.5 pl-5 leading-relaxed text-stone-700 dark:text-stone-300">
          <li>Illegal, abusive, defamatory, harassing, or hateful.</li>
          <li>Spam, unsolicited advertising, phishing links, or impersonation.</li>
          <li>Infringing on another party&apos;s privacy or intellectual property rights.</li>
        </ul>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          The operator reserves the right to hide or remove any public message or display name
          that violates these guidelines, or to mark it private, without notice.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          4. Refunds &amp; Cancellations
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          Completed voluntary tips are generally non-refundable. Exceptions apply for accidental
          duplicate charges or unauthorized transactions as detailed in our{" "}
          <Link
            href="/refund"
            className="text-amber-700 underline underline-offset-4 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
          >
            Refund &amp; Cancellation Policy
          </Link>
          .
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          5. Availability &amp; Limitation of Liability
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          {siteConfig.name} is provided &ldquo;as is&rdquo; without warranties of uninterrupted
          availability. To the maximum extent permitted by applicable law,{" "}
          {siteConfig.creatorName} is not liable for indirect, incidental, or consequential
          damages arising from the use of this site or third-party payment services.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          6. Governing Law &amp; Jurisdiction
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          These terms are governed by the laws of India. Any disputes arising from these terms or
          payments made through this site shall be subject to the exclusive jurisdiction of the
          competent courts in{" "}
          <strong className="font-medium text-stone-900 dark:text-stone-100">
            {siteConfig.location}
          </strong>{" "}
          (update this placeholder city in{" "}
          <code className="font-mono text-xs">src/config/site.ts</code> if needed).
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          7. Updates &amp; Contact
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          These terms may be updated from time to time; the latest revision date is noted above.
          Questions may be sent to{" "}
          <a
            href={`mailto:${siteConfig.email}`}
            className="text-amber-700 underline underline-offset-4 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
          >
            {siteConfig.email}
          </a>
          .
        </p>
      </section>
    </PolicyShell>
  );
}
