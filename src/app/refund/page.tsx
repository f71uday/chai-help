import type { Metadata } from "next";
import Link from "next/link";
import { PolicyShell } from "@/components/PolicyShell";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `Refund & Cancellation Policy — ${siteConfig.name}`,
  description: `Refund, cancellation, and duplicate-charge resolution policy for voluntary tips sent via ${siteConfig.name}.`,
};

export default function RefundPage() {
  return (
    <PolicyShell
      title="Refund & Cancellation Policy"
      description={`Clear guidelines on cancellations, accidental duplicate charges, and refunds for voluntary tips made on ${siteConfig.name}.`}
      updatedAt="December 2026"
    >
      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          1. Cancellations
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          All tips on {siteConfig.name} are{" "}
          <strong className="font-medium text-stone-900 dark:text-stone-100">
            one-time voluntary payments
          </strong>
          . There are no recurring subscriptions, memberships, or automatic renewals to cancel.
          If you close the checkout modal before completing authorization, no charge is captured.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          2. General Refund Policy
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          Because tips are voluntary gestures of support for open-source and independent software
          work—and are not tied to the sale of physical goods or contracted services—completed
          tips are{" "}
          <strong className="font-medium text-stone-900 dark:text-stone-100">
            generally non-refundable
          </strong>
          .
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          3. Eligible Exceptions (7-Day Window)
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          We gladly review and approve refunds in the following situations when reported within{" "}
          <strong className="font-medium text-stone-900 dark:text-stone-100">
            7 calendar days
          </strong>{" "}
          of the transaction:
        </p>
        <ul className="list-disc space-y-2 pl-5 leading-relaxed text-stone-700 dark:text-stone-300">
          <li>
            <strong className="font-medium text-stone-900 dark:text-stone-100">
              Accidental duplicate charge:
            </strong>{" "}
            you were billed more than once for the same intended tip.
          </li>
          <li>
            <strong className="font-medium text-stone-900 dark:text-stone-100">
              Unauthorized payment:
            </strong>{" "}
            a transaction was made without your knowledge or consent.
          </li>
          <li>
            <strong className="font-medium text-stone-900 dark:text-stone-100">
              Technical or amount error:
            </strong>{" "}
            an obvious decimal or currency-selection mistake submitted accidentally.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          4. How to Request a Refund
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          Email{" "}
          <a
            href={`mailto:${siteConfig.email}`}
            className="text-amber-700 underline underline-offset-4 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
          >
            {siteConfig.email}
          </a>{" "}
          within 7 days of the payment date with:
        </p>
        <ul className="list-disc space-y-1.5 pl-5 leading-relaxed text-stone-700 dark:text-stone-300">
          <li>
            Your Razorpay Payment ID (e.g. <code className="font-mono text-xs">pay_XXXXXXXX</code>).
          </li>
          <li>The amount, currency, and date of the transaction.</li>
          <li>A short note explaining the reason for the request.</li>
        </ul>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          We respond to refund requests within 2 business days. Visit our{" "}
          <Link
            href="/contact"
            className="text-amber-700 underline underline-offset-4 hover:text-amber-800 dark:text-amber-400 dark:hover:text-amber-300"
          >
            Contact page
          </Link>{" "}
          for operator details.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-stone-900 dark:text-stone-100">
          5. Processing Timeline
        </h2>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          Approved refunds are initiated directly through{" "}
          <strong className="font-medium text-stone-900 dark:text-stone-100">Razorpay</strong>{" "}
          back to the original payment method (UPI handle, card, or bank account). Once
          initiated, funds typically reflect within{" "}
          <strong className="font-medium text-stone-900 dark:text-stone-100">
            5–7 business days
          </strong>
          , depending on your bank or payment provider.
        </p>
        <p className="leading-relaxed text-stone-700 dark:text-stone-300">
          For failed transactions where money was debited from your bank account but the tip was
          not captured, Razorpay and your bank typically auto-reverse the amount within 5–7
          business days.
        </p>
      </section>
    </PolicyShell>
  );
}
