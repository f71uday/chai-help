"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Coffee, Info, Loader2, RotateCcw } from "lucide-react";
import { siteConfig, type SupportedCurrency } from "@/config/site";
import { formatDisplayName, formatMoney } from "@/lib/format";
import type { PublicTip } from "@/lib/tips-service";

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayCheckoutInstance;
  }
}

interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error?: {
    code?: string;
    description?: string;
    reason?: string;
  };
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: { name?: string };
  notes?: Record<string, string>;
  theme?: { color?: string };
  modal?: {
    ondismiss?: () => void;
    escape?: boolean;
    backdropclose?: boolean;
  };
  handler: (response: RazorpaySuccessResponse) => void;
}

interface RazorpayCheckoutInstance {
  open: () => void;
  on: (
    event: "payment.failed",
    callback: (response: RazorpayFailureResponse) => void
  ) => void;
}

interface CreateOrderResponse {
  orderId: string;
  amount: number;
  currency: SupportedCurrency;
  displayAmount: number;
  displayCurrency: SupportedCurrency;
  keyId: string;
  error?: string;
  code?: string;
}

interface VerifyPaymentResponse {
  ok?: boolean;
  tip?: PublicTip;
  error?: string;
}

interface ConfirmedReceipt {
  paymentId: string;
  amountMinor: number;
  currency: SupportedCurrency;
  units: number;
  supporterName: string | null;
}

interface TipFormProps {
  creatorUsername: string;
  creatorDisplayName: string;
  unitPriceInr: number;
  usdEnabled: boolean;
  onSuccess?: (tip: PublicTip) => void;
}

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";
const PRESETS = [1, 3, 5] as const;

let razorpayScriptPromise: Promise<boolean> | null = null;

function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise<boolean>((resolve) => {
      const existing = document.querySelector<HTMLScriptElement>(
        `script[src="${RAZORPAY_SCRIPT_URL}"]`
      );
      if (existing) {
        existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)), {
          once: true,
        });
        existing.addEventListener("error", () => resolve(false), { once: true });
        return;
      }

      const script = document.createElement("script");
      script.src = RAZORPAY_SCRIPT_URL;
      script.async = true;
      script.onload = () => resolve(Boolean(window.Razorpay));
      script.onerror = () => {
        razorpayScriptPromise = null;
        resolve(false);
      };
      document.body.appendChild(script);
    });
  }

  return razorpayScriptPromise;
}

export function TipForm({
  creatorUsername,
  creatorDisplayName,
  unitPriceInr,
  usdEnabled,
  onSuccess,
}: TipFormProps) {
  const router = useRouter();
  const [currency, setCurrency] = useState<SupportedCurrency>("INR");
  const [units, setUnits] = useState<number>(3);
  const [customQty, setCustomQty] = useState<string>("3");
  const [supporterName, setSupporterName] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "creating" | "verifying" | "success">(
    "idle"
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSetupHint, setIsSetupHint] = useState(false);
  const [receipt, setReceipt] = useState<ConfirmedReceipt | null>(null);

  const unitPrice = currency === "USD" ? siteConfig.unit.prices.USD : unitPriceInr;
  const maxUnits = Math.max(
    1,
    Math.min(1000, Math.floor(siteConfig.limits[currency].max / unitPrice))
  );

  const activeAmountMajor = useMemo(() => units * unitPrice, [units, unitPrice]);
  const activeAmountMinor = Math.round(activeAmountMajor * 100);
  const isBusy = status === "creating" || status === "verifying";

  function clearError() {
    setErrorMessage(null);
    setIsSetupHint(false);
  }

  function handleSelectPreset(preset: number) {
    setUnits(preset);
    setCustomQty(String(preset));
    clearError();
  }

  function handleCustomQtyChange(raw: string) {
    const digitsOnly = raw.replace(/[^0-9]/g, "");
    setCustomQty(digitsOnly);
    clearError();
    const parsed = Number(digitsOnly);
    if (Number.isInteger(parsed) && parsed >= 1) {
      setUnits(Math.min(maxUnits, parsed));
    }
  }

  function handleReset() {
    setReceipt(null);
    setStatus("idle");
    setMessage("");
    clearError();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearError();

    const finalQty = Number(customQty);
    if (!Number.isInteger(finalQty) || finalQty < 1 || finalQty > maxUnits) {
      setErrorMessage(`Please enter a number of chais between 1 and ${maxUnits}.`);
      return;
    }

    const totalMajor = finalQty * unitPrice;
    const limits = siteConfig.limits[currency];
    if (totalMajor < limits.min || totalMajor > limits.max) {
      setErrorMessage(
        `Amount must be between ${formatMoney(limits.min * 100, currency)} and ${formatMoney(limits.max * 100, currency)}.`
      );
      return;
    }

    setStatus("creating");

    try {
      const [orderResponse, scriptLoaded] = await Promise.all([
        fetch("/api/payments/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            creatorUsername,
            currency,
            amountMajor: totalMajor,
            units: finalQty,
            supporterName: supporterName.trim() || undefined,
            message: message.trim() || undefined,
            isPrivate: false,
          }),
        }),
        loadRazorpayCheckoutScript(),
      ]);

      const orderData = (await orderResponse
        .json()
        .catch(() => ({}))) as Partial<CreateOrderResponse>;

      if (!orderResponse.ok) {
        if (orderResponse.status === 503 || orderData.code === "NOT_CONFIGURED") {
          setIsSetupHint(true);
        }
        setErrorMessage(
          orderData.error || "Could not start checkout right now. Please try again."
        );
        setStatus("idle");
        return;
      }

      if (!scriptLoaded || !window.Razorpay) {
        setErrorMessage(
          "Could not load Razorpay checkout. Please check your connection or ad blocker."
        );
        setStatus("idle");
        return;
      }

      if (
        !orderData.orderId ||
        !orderData.keyId ||
        !orderData.amount ||
        !orderData.currency
      ) {
        setErrorMessage("Received an incomplete order response from the server.");
        setStatus("idle");
        return;
      }

      const chargedAmountMinor = orderData.amount;
      const chargedCurrency = orderData.currency;
      const submittedName = supporterName.trim() || null;

      const razorpayInstance = new window.Razorpay({
        key: orderData.keyId,
        amount: chargedAmountMinor,
        currency: chargedCurrency,
        name: siteConfig.name,
        description: `${finalQty} ${finalQty === 1 ? "chai" : "chais"} for ${creatorDisplayName}`,
        order_id: orderData.orderId,
        prefill: { name: submittedName ?? undefined },
        notes: {
          creator: creatorUsername,
          purpose: `Voluntary support for ${creatorDisplayName}`,
        },
        theme: { color: "#A8541A" },
        modal: {
          escape: true,
          backdropclose: false,
          ondismiss: () => {
            setStatus((current) => (current === "creating" ? "idle" : current));
          },
        },
        handler: async (response: RazorpaySuccessResponse) => {
          setStatus("verifying");
          clearError();

          try {
            const verifyRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyData = (await verifyRes
              .json()
              .catch(() => ({}))) as VerifyPaymentResponse;

            if (!verifyRes.ok || !verifyData.ok) {
              setErrorMessage(
                verifyData.error ||
                  "Payment was received, but could not be confirmed immediately. It will sync shortly."
              );
              setStatus("idle");
              return;
            }

            setReceipt({
              paymentId: response.razorpay_payment_id,
              amountMinor: chargedAmountMinor,
              currency: chargedCurrency,
              units: finalQty,
              supporterName: submittedName,
            });
            setStatus("success");

            if (verifyData.tip && onSuccess) {
              onSuccess(verifyData.tip);
            }
            router.refresh();
          } catch {
            setErrorMessage(
              "Network error while confirming your payment. Please refresh in a moment."
            );
            setStatus("idle");
          }
        },
      });

      razorpayInstance.on("payment.failed", (failure) => {
        const detail = failure.error?.description?.trim();
        setErrorMessage(
          detail
            ? `Payment did not go through: ${detail}`
            : "Payment did not go through. No amount was captured."
        );
        setStatus("idle");
      });
      razorpayInstance.open();
    } catch {
      setErrorMessage("Could not reach the server. Please try again.");
      setStatus("idle");
    }
  }

  if (status === "success" && receipt) {
    return (
      <div
        id="tip-confirmation-card"
        className="animate-gentle-in rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] p-7 text-center shadow-sm shadow-black/[0.04] dark:border-[#332920] dark:bg-[#1E1813] dark:shadow-none"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#A8541A] text-[#FFFFFF]">
          <svg viewBox="0 0 24 24" fill="none" className="h-7 w-7" aria-hidden="true">
            <path
              d="M5.5 12.75L9.75 17L18.5 7.5"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-check-draw"
            />
          </svg>
        </div>

        <h2 className="mt-5 text-xl font-extrabold tracking-tight text-[#222222] dark:text-[#F5F4F0]">
          Thank you{receipt.supporterName ? `, ${receipt.supporterName}` : ""}!
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#666666] dark:text-[#A9A69E]">
          You sent{" "}
          <span className="font-bold text-[#222222] dark:text-[#F5F4F0]">
            {receipt.units} {receipt.units === 1 ? "chai" : "chais"}
          </span>{" "}
          ({formatMoney(receipt.amountMinor, receipt.currency)}) to{" "}
          {creatorDisplayName}.
        </p>

        <p className="mt-4 rounded-2xl bg-[#FBF5EC] px-4 py-2.5 font-mono text-xs text-[#666666] dark:bg-[#14100D] dark:text-[#A9A69E]">
          Receipt: {receipt.paymentId}
        </p>

        <button
          id="tip-send-another-btn"
          type="button"
          onClick={handleReset}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#EDE0CE] bg-[#FFFFFF] px-5 py-3 text-sm font-bold text-[#222222] transition-colors hover:bg-[#FBF5EC] dark:border-[#332920] dark:bg-[#25241F] dark:text-[#F5F4F0] dark:hover:bg-[#332920]"
        >
          <RotateCcw className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          Buy another chai
        </button>
      </div>
    );
  }

  return (
    <form
      id="tip-form"
      onSubmit={handleSubmit}
      noValidate
      className="rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] p-6 shadow-sm shadow-black/[0.04] sm:p-7 dark:border-[#332920] dark:bg-[#1E1813] dark:shadow-none"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold tracking-tight text-[#222222] dark:text-[#F5F4F0]">
          Buy{" "}
          <span className="text-[#A8541A] dark:text-[#E5A362]">
            {formatDisplayName(creatorDisplayName.split(" ")[0])}
          </span>{" "}
          a chai
        </h2>

        {usdEnabled ? (
          <div
            role="group"
            aria-label="Currency"
            className="inline-flex rounded-full bg-[#FBF5EC] p-0.5 ring-1 ring-inset ring-[#EDE0CE] dark:bg-[#14100D] dark:ring-[#332920]"
          >
            {(["INR", "USD"] as const).map((code) => (
              <button
                key={code}
                type="button"
                aria-pressed={currency === code}
                onClick={() => {
                  setCurrency(code);
                  clearError();
                }}
                className={`rounded-full px-2.5 py-1 text-xs font-bold transition-colors ${
                  currency === code
                    ? "bg-[#222222] text-[#FFFFFF] dark:bg-[#D98A42] dark:text-[#1A130D]"
                    : "text-[#666666] hover:text-[#222222] dark:text-[#A9A69E]"
                }`}
              >
                {code === "INR" ? "₹" : "$"}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {/* Iconic Buy Me a Coffee inline selector: ☕ × [1] [3] [5] [qty] */}
      <div className="mt-5 flex items-center justify-between gap-2 rounded-2xl border border-[#E6CCB0] bg-[#FBF3E7] px-4 py-3.5 dark:border-[#4A3422] dark:bg-[#241B13]">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#A8541A] text-[#FFFFFF]">
            <Coffee className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
          </span>
          <span className="text-base font-bold text-[#666666] dark:text-[#C5C0B4]">
            ×
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {PRESETS.map((preset) => {
            const selected = Number(customQty) === preset;
            return (
              <button
                key={preset}
                id={`preset-unit-${preset}`}
                type="button"
                aria-pressed={selected}
                onClick={() => handleSelectPreset(preset)}
                className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#222222]/30 sm:h-11 sm:w-11 ${
                  selected
                    ? "bg-[#222222] text-[#FFFFFF] dark:bg-[#D98A42] dark:text-[#1A130D]"
                    : "border border-[#E6DFCE] bg-[#FFFFFF] text-[#222222] hover:border-[#222222] dark:border-[#3D392E] dark:bg-[#1E1813] dark:text-[#F5F4F0] dark:hover:border-[#D98A42]"
                }`}
              >
                {preset}
              </button>
            );
          })}

          <label htmlFor="custom-qty-input" className="sr-only">
            Custom number of chais
          </label>
          <input
            id="custom-qty-input"
            type="text"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={3}
            value={customQty}
            onChange={(e) => handleCustomQtyChange(e.target.value)}
            placeholder="10"
            className="h-10 w-12 rounded-xl border border-[#E6DFCE] bg-[#FFFFFF] text-center text-sm font-extrabold text-[#222222] placeholder:font-semibold placeholder:text-[#B5B0A4] focus:border-[#222222] focus:outline-none sm:h-11 sm:w-14 dark:border-[#3D392E] dark:bg-[#1E1813] dark:text-[#F5F4F0] dark:focus:border-[#D98A42]"
          />
        </div>
      </div>

      <p className="mt-2 text-right text-xs font-medium text-[#888888] dark:text-[#8C8980]">
        {formatMoney(unitPrice * 100, currency)} each
      </p>

      {/* Clean, minimal supporter inputs */}
      <div className="mt-4 space-y-3">
        <div>
          <label htmlFor="supporter-name-input" className="sr-only">
            Name or @handle
          </label>
          <input
            id="supporter-name-input"
            type="text"
            maxLength={80}
            autoComplete="name"
            value={supporterName}
            onChange={(e) => setSupporterName(e.target.value)}
            placeholder="Name or @yoursocial (optional)"
            className="w-full rounded-2xl border border-[#EDE0CE] bg-[#FBF5EC] px-4 py-3 text-sm text-[#222222] placeholder:text-[#9A968E] transition-colors focus:border-[#222222] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#332920] dark:bg-[#14100D] dark:text-[#F5F4F0] dark:placeholder:text-[#66635C] dark:focus:border-[#D98A42] dark:focus:bg-[#1E1813]"
          />
        </div>

        <div>
          <label htmlFor="supporter-message-input" className="sr-only">
            Say something nice
          </label>
          <textarea
            id="supporter-message-input"
            rows={3}
            maxLength={400}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Say something nice... (optional)"
            className="w-full resize-none rounded-2xl border border-[#EDE0CE] bg-[#FBF5EC] px-4 py-3 text-sm leading-relaxed text-[#222222] placeholder:text-[#9A968E] transition-colors focus:border-[#222222] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#332920] dark:bg-[#14100D] dark:text-[#F5F4F0] dark:placeholder:text-[#66635C] dark:focus:border-[#D98A42] dark:focus:bg-[#1E1813]"
          />
        </div>
      </div>

      {errorMessage ? (
        <div
          id="tip-form-error"
          role="alert"
          className={`mt-4 flex items-start gap-2 rounded-2xl px-4 py-3 text-xs leading-relaxed ${
            isSetupHint
              ? "bg-[#FBF3E7] text-[#7A3B12] ring-1 ring-inset ring-[#E6CCB0] dark:bg-[#241B13] dark:text-[#F2B880] dark:ring-[#4A3422]"
              : "bg-[#FEF2F2] text-[#991B1B] ring-1 ring-inset ring-[#FECACA] dark:bg-[#2A1515] dark:text-[#FCA5A5] dark:ring-[#4A2020]"
          }`}
        >
          {isSetupHint ? (
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{errorMessage}</span>
        </div>
      ) : null}

      <button
        id="tip-submit-btn"
        type="submit"
        disabled={isBusy}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#A8541A] px-6 py-3.5 text-[15px] font-extrabold text-[#FFFFFF] transition-transform hover:bg-[#8F4513] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#222222]/30"
      >
        {isBusy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {status === "verifying" ? "Confirming..." : "Opening Razorpay..."}
          </>
        ) : (
          <>Support {formatMoney(activeAmountMinor, currency)}</>
        )}
      </button>

      <p className="mt-3 text-center text-[11px] text-[#888888] dark:text-[#7D7A72]">
        UPI, cards &amp; netbanking · No account needed
      </p>
    </form>
  );
}
