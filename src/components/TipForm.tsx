"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Coffee,
  Globe,
  Info,
  Loader2,
  Lock,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { siteConfig, type SupportedCurrency } from "@/config/site";
import { formatMoney } from "@/lib/format";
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
  prefill?: {
    name?: string;
    email?: string;
  };
  notes?: Record<string, string>;
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
    escape?: boolean;
    backdropclose?: boolean;
  };
  handler: (response: RazorpaySuccessResponse) => void;
}

interface RazorpayCheckoutInstance {
  open: () => void;
  on: (event: "payment.failed", callback: (response: RazorpayFailureResponse) => void) => void;
}

interface CreateOrderResponse {
  orderId: string;
  amount: number;
  currency: SupportedCurrency;
  displayAmount: number;
  displayCurrency: SupportedCurrency;
  convertedFromUsd: boolean;
  keyId: string;
  tipId: string;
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
  displayAmountMinor: number;
  displayCurrency: SupportedCurrency;
  chargedAmountMinor: number;
  chargedCurrency: SupportedCurrency;
  convertedFromUsd: boolean;
  units: number | null;
  supporterName: string | null;
}

interface TipFormProps {
  usdEnabled: boolean;
  usdToInrRate: number;
  onSuccess?: (tip: PublicTip) => void;
}

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";
const MESSAGE_MAX_LENGTH = 400;
const NAME_MAX_LENGTH = 80;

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
        existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)), { once: true });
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

export function TipForm({ usdEnabled, usdToInrRate, onSuccess }: TipFormProps) {
  const router = useRouter();
  const customInputRef = useRef<HTMLInputElement | null>(null);

  const [currency, setCurrency] = useState<SupportedCurrency>("INR");
  const [units, setUnits] = useState<number>(siteConfig.presetUnits[1] ?? 3);
  const [isCustom, setIsCustom] = useState(false);
  const [customAmount, setCustomAmount] = useState<string>("");

  const [supporterName, setSupporterName] = useState("");
  const [supporterEmail, setSupporterEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);

  const [status, setStatus] = useState<"idle" | "creating" | "verifying" | "success">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSetupHint, setIsSetupHint] = useState(false);
  const [receipt, setReceipt] = useState<ConfirmedReceipt | null>(null);

  const unitPrice = siteConfig.unit.prices[currency];
  const limits = siteConfig.limits[currency];
  const currencySymbol = currency === "INR" ? "₹" : "$";
  const maxUnitsForLimit = Math.max(1, Math.floor(limits.max / unitPrice));

  const activeAmountMajor = useMemo(() => {
    if (isCustom) {
      const parsed = Number(customAmount);
      return Number.isFinite(parsed) ? parsed : 0;
    }
    return units * unitPrice;
  }, [isCustom, customAmount, units, unitPrice]);

  const activeAmountMinor = Math.round(activeAmountMajor * 100);
  const estimatedInrMinor = useMemo(() => {
    if (currency !== "USD" || usdEnabled || activeAmountMajor <= 0) return null;
    return Math.round(activeAmountMajor * usdToInrRate * 100);
  }, [currency, usdEnabled, activeAmountMajor, usdToInrRate]);

  const isBusy = status === "creating" || status === "verifying";

  function clearError() {
    setErrorMessage(null);
    setIsSetupHint(false);
  }

  function handleCurrencyChange(next: SupportedCurrency) {
    if (next === currency) return;
    setCurrency(next);
    clearError();
    if (isCustom) {
      const nextPrice = siteConfig.unit.prices[next];
      setCustomAmount(String(units * nextPrice));
    }
  }

  function handleSelectPreset(preset: number) {
    setIsCustom(false);
    setUnits(preset);
    clearError();
  }

  function handleStepUnits(delta: number) {
    setIsCustom(false);
    setUnits((prev) => Math.max(1, Math.min(maxUnitsForLimit, prev + delta)));
    clearError();
  }

  function handleEnableCustom() {
    setIsCustom(true);
    if (!customAmount) {
      setCustomAmount(String(units * unitPrice));
    }
    clearError();
    window.setTimeout(() => {
      customInputRef.current?.focus();
    }, 0);
  }

  function handleResetForm() {
    setReceipt(null);
    setStatus("idle");
    setMessage("");
    setIsPrivate(false);
    clearError();
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearError();

    if (!Number.isFinite(activeAmountMajor) || activeAmountMajor <= 0) {
      setErrorMessage("Please enter a valid amount to continue.");
      return;
    }

    if (activeAmountMajor < limits.min || activeAmountMajor > limits.max) {
      setErrorMessage(
        `Please enter an amount between ${formatMoney(limits.min * 100, currency)} and ${formatMoney(limits.max * 100, currency)}.`
      );
      return;
    }

    const trimmedEmail = supporterEmail.trim();
    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMessage("Please enter a valid email address or leave it blank.");
      return;
    }

    setStatus("creating");

    try {
      const [orderResponse, scriptLoaded] = await Promise.all([
        fetch("/api/payments/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            currency,
            amountMajor: Number(activeAmountMajor.toFixed(2)),
            units: isCustom ? undefined : units,
            supporterName: supporterName.trim() || undefined,
            supporterEmail: trimmedEmail || undefined,
            message: message.trim() || undefined,
            isPrivate,
          }),
        }),
        loadRazorpayCheckoutScript(),
      ]);

      const orderData = (await orderResponse.json().catch(() => ({}))) as Partial<CreateOrderResponse>;

      if (!orderResponse.ok) {
        if (orderResponse.status === 503 || orderData.code === "NOT_CONFIGURED") {
          setIsSetupHint(true);
          setErrorMessage(
            orderData.error ||
              "Payments aren't configured yet. Add DATABASE_URL and Razorpay API keys to your environment to test checkout."
          );
        } else {
          setErrorMessage(
            orderData.error || "Could not start checkout right now. Please try again."
          );
        }
        setStatus("idle");
        return;
      }

      if (!scriptLoaded || !window.Razorpay) {
        setErrorMessage(
          "Could not load the Razorpay checkout script. Please check your connection or ad blocker and try again."
        );
        setStatus("idle");
        return;
      }

      if (!orderData.orderId || !orderData.keyId || !orderData.amount || !orderData.currency) {
        setErrorMessage("Received an incomplete order response from the server.");
        setStatus("idle");
        return;
      }

      const displayAmountMinor = orderData.displayAmount ?? activeAmountMinor;
      const displayCurrency = orderData.displayCurrency ?? currency;
      const chargedAmountMinor = orderData.amount;
      const chargedCurrency = orderData.currency;
      const convertedFromUsd = Boolean(orderData.convertedFromUsd);
      const selectedUnits = isCustom ? null : units;
      const submittedName = supporterName.trim() || null;

      const options: RazorpayCheckoutOptions = {
        key: orderData.keyId,
        amount: chargedAmountMinor,
        currency: chargedCurrency,
        name: siteConfig.name,
        description: selectedUnits
          ? `${selectedUnits} ${selectedUnits === 1 ? siteConfig.unit.singular : siteConfig.unit.plural} for ${siteConfig.creatorName}`
          : `Support for ${siteConfig.creatorName}`,
        order_id: orderData.orderId,
        prefill: {
          name: submittedName ?? undefined,
          email: trimmedEmail || undefined,
        },
        notes: {
          purpose: `Voluntary support for ${siteConfig.creatorName}`,
        },
        theme: {
          color: "#B45309",
        },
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
            const verifyResponse = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyData = (await verifyResponse
              .json()
              .catch(() => ({}))) as VerifyPaymentResponse;

            if (!verifyResponse.ok || !verifyData.ok) {
              setErrorMessage(
                verifyData.error ||
                  "Payment was received, but we could not verify it immediately. If you were charged, it will be reconciled shortly via webhook."
              );
              setStatus("idle");
              return;
            }

            setReceipt({
              paymentId: response.razorpay_payment_id,
              displayAmountMinor,
              displayCurrency,
              chargedAmountMinor,
              chargedCurrency,
              convertedFromUsd,
              units: selectedUnits,
              supporterName: submittedName,
            });
            setStatus("success");

            if (verifyData.tip && onSuccess) {
              onSuccess(verifyData.tip);
            }
            router.refresh();
          } catch {
            setErrorMessage(
              "Network error while confirming your payment. Please check your receipt or refresh in a moment."
            );
            setStatus("idle");
          }
        },
      };

      const razorpayInstance = new window.Razorpay(options);
      razorpayInstance.on("payment.failed", (failure) => {
        const detail = failure.error?.description?.trim();
        setErrorMessage(
          detail
            ? `Payment did not go through: ${detail}`
            : "Payment did not go through. No amount was captured — feel free to try again."
        );
        setStatus("idle");
      });
      razorpayInstance.open();
    } catch {
      setErrorMessage("Could not reach the server. Please check your connection and try again.");
      setStatus("idle");
    }
  }

  if (status === "success" && receipt) {
    return (
      <div
        id="tip-confirmation-card"
        className="animate-gentle-in rounded-2xl border border-[#E7E0D5] bg-[#FFFFFF] p-6 shadow-sm shadow-[#1C1917]/[0.03] sm:p-7 dark:border-[#2E2A25] dark:bg-[#1C1A17] dark:shadow-none"
      >
        <div className="flex flex-col items-center py-4 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#D9E2D2] bg-[#EFF4EB] text-[#3E5C32] dark:border-[#2F3F29] dark:bg-[#1E261A] dark:text-[#9FC68F]">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-7 w-7"
              aria-hidden="true"
            >
              <path
                d="M5.5 12.75L9.75 17L18.5 7.5"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-check-draw"
              />
            </svg>
          </div>

          <h2 className="mt-5 text-xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F5EFE6]">
            Thank you{receipt.supporterName ? `, ${receipt.supporterName}` : ""}
          </h2>
          <p className="mt-2 max-w-xs text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
            Your support of{" "}
            <span className="font-mono font-medium text-[#1C1917] dark:text-[#F5EFE6]">
              {formatMoney(receipt.displayAmountMinor, receipt.displayCurrency)}
            </span>
            {receipt.units
              ? ` (${receipt.units} ${receipt.units === 1 ? siteConfig.unit.singular : siteConfig.unit.plural})`
              : ""}{" "}
            has been verified and added to the wall.
          </p>

          <dl className="mt-6 w-full space-y-2.5 rounded-xl border border-[#E7E0D5] bg-[#FAF7F2] px-4 py-3.5 text-left text-xs dark:border-[#2E2A25] dark:bg-[#151412]">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#78716C] dark:text-[#8C857D]">Receipt ID</dt>
              <dd className="truncate font-mono font-medium text-[#1C1917] dark:text-[#F5EFE6]">
                {receipt.paymentId}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-[#78716C] dark:text-[#8C857D]">Charged</dt>
              <dd className="font-mono font-medium text-[#1C1917] dark:text-[#F5EFE6]">
                {formatMoney(receipt.chargedAmountMinor, receipt.chargedCurrency)}
                {receipt.convertedFromUsd ? " (INR equiv.)" : ""}
              </dd>
            </div>
          </dl>

          <button
            id="tip-send-another-btn"
            type="button"
            onClick={handleResetForm}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#E7E0D5] bg-[#FFFFFF] px-4 py-2.5 text-sm font-medium text-[#1C1917] transition-colors hover:bg-[#F3EDE3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]/40 dark:border-[#2E2A25] dark:bg-[#25221E] dark:text-[#F5EFE6] dark:hover:bg-[#2E2A25]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            Send another {siteConfig.unit.singular}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      id="tip-form"
      onSubmit={handleSubmit}
      noValidate
      className="rounded-2xl border border-[#E7E0D5] bg-[#FFFFFF] p-6 shadow-sm shadow-[#1C1917]/[0.03] sm:p-7 dark:border-[#2E2A25] dark:bg-[#1C1A17] dark:shadow-none"
    >
      {/* Header + Currency Toggle */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-[#1C1917] dark:text-[#F5EFE6]">
            Send a {siteConfig.unit.singular}
          </h2>
          <p className="mt-0.5 text-xs text-[#78716C] dark:text-[#8C857D]">
            {currencySymbol}
            {unitPrice} per {siteConfig.unit.singular}
          </p>
        </div>

        <div
          role="group"
          aria-label="Select currency"
          className="inline-flex rounded-lg border border-[#E7E0D5] bg-[#FAF7F2] p-0.5 dark:border-[#2E2A25] dark:bg-[#151412]"
        >
          <button
            id="currency-inr-btn"
            type="button"
            aria-pressed={currency === "INR"}
            onClick={() => handleCurrencyChange("INR")}
            className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]/40 ${
              currency === "INR"
                ? "bg-[#FFFFFF] text-[#1C1917] shadow-xs dark:bg-[#25221E] dark:text-[#F5EFE6]"
                : "text-[#78716C] hover:text-[#1C1917] dark:text-[#8C857D] dark:hover:text-[#F5EFE6]"
            }`}
          >
            INR ₹
          </button>
          <button
            id="currency-usd-btn"
            type="button"
            aria-pressed={currency === "USD"}
            onClick={() => handleCurrencyChange("USD")}
            className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]/40 ${
              currency === "USD"
                ? "bg-[#FFFFFF] text-[#1C1917] shadow-xs dark:bg-[#25221E] dark:text-[#F5EFE6]"
                : "text-[#78716C] hover:text-[#1C1917] dark:text-[#8C857D] dark:hover:text-[#F5EFE6]"
            }`}
          >
            USD $
          </button>
        </div>
      </div>

      {/* Honest INR fallback notice when international USD isn't active */}
      {currency === "USD" && !usdEnabled ? (
        <div
          id="usd-fallback-notice"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#E7DCC9] bg-[#FBF6EC] px-3.5 py-2.5 text-xs leading-relaxed text-[#6E4B1B] dark:border-[#3D301C] dark:bg-[#221B11] dark:text-[#DFC08F]"
        >
          <Globe className="mt-0.5 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>
            International cards pending activation — USD amounts are charged in equivalent INR
            {estimatedInrMinor ? (
              <>
                {" "}
                (<span className="font-mono font-medium">≈ {formatMoney(estimatedInrMinor, "INR")}</span> at ₹{usdToInrRate}/USD)
              </>
            ) : null}
            .
          </span>
        </div>
      ) : null}

      {/* Preset Units + Stepper */}
      <div className="mt-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
            Choose amount
          </span>
          <button
            id="toggle-custom-amount-btn"
            type="button"
            onClick={() => (isCustom ? handleSelectPreset(units) : handleEnableCustom())}
            className="text-xs font-medium text-[#B45309] transition-colors hover:text-[#92400E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]/40 dark:text-[#F59E0B] dark:hover:text-[#FBBF24]"
          >
            {isCustom ? `Back to ${siteConfig.unit.plural}` : "Custom amount"}
          </button>
        </div>

        {!isCustom ? (
          <div className="mt-2.5 space-y-2.5">
            <div className="grid grid-cols-3 gap-2">
              {siteConfig.presetUnits.map((preset) => {
                const selected = !isCustom && units === preset;
                return (
                  <button
                    key={preset}
                    id={`preset-unit-${preset}`}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleSelectPreset(preset)}
                    className={`flex flex-col items-center justify-center rounded-xl border px-3 py-2.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]/40 ${
                      selected
                        ? "border-[#B45309] bg-[#FEF7EC] text-[#1C1917] dark:border-[#D97706] dark:bg-[#2A2013] dark:text-[#F5EFE6]"
                        : "border-[#E7E0D5] bg-[#FAF7F2]/70 text-[#57534E] hover:border-[#D5C9B6] hover:text-[#1C1917] dark:border-[#2E2A25] dark:bg-[#151412] dark:text-[#A8A29E] dark:hover:border-[#443D35] dark:hover:text-[#F5EFE6]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1 text-sm font-semibold">
                      <Coffee className="h-3.5 w-3.5 text-[#B45309] dark:text-[#F59E0B]" strokeWidth={1.9} aria-hidden="true" />
                      {preset}
                    </span>
                    <span className="mt-0.5 font-mono text-[11px] text-[#78716C] dark:text-[#8C857D]">
                      {formatMoney(preset * unitPrice * 100, currency)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#E7E0D5] bg-[#FAF7F2]/70 px-3 py-2 dark:border-[#2E2A25] dark:bg-[#151412]">
              <span className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
                Quantity
              </span>
              <div className="flex items-center gap-2">
                <button
                  id="unit-decrement-btn"
                  type="button"
                  onClick={() => handleStepUnits(-1)}
                  disabled={units <= 1}
                  aria-label={`Decrease ${siteConfig.unit.singular} count`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#E7E0D5] bg-[#FFFFFF] text-[#1C1917] transition-colors hover:bg-[#F3EDE3] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]/40 dark:border-[#2E2A25] dark:bg-[#1C1A17] dark:text-[#F5EFE6] dark:hover:bg-[#25221E]"
                >
                  <Minus className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
                </button>
                <span
                  id="unit-count-display"
                  aria-live="polite"
                  className="min-w-[2.25rem] text-center font-mono text-sm font-semibold text-[#1C1917] dark:text-[#F5EFE6]"
                >
                  {units}
                </span>
                <button
                  id="unit-increment-btn"
                  type="button"
                  onClick={() => handleStepUnits(1)}
                  disabled={units >= maxUnitsForLimit}
                  aria-label={`Increase ${siteConfig.unit.singular} count`}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-[#E7E0D5] bg-[#FFFFFF] text-[#1C1917] transition-colors hover:bg-[#F3EDE3] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]/40 dark:border-[#2E2A25] dark:bg-[#1C1A17] dark:text-[#F5EFE6] dark:hover:bg-[#25221E]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-2.5">
            <label htmlFor="custom-amount-input" className="sr-only">
              Custom amount in {currency}
            </label>
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3.5 font-mono text-sm font-medium text-[#78716C] dark:text-[#8C857D]">
                {currencySymbol}
              </span>
              <input
                ref={customInputRef}
                id="custom-amount-input"
                type="number"
                inputMode="decimal"
                step="any"
                min={limits.min}
                max={limits.max}
                value={customAmount}
                onChange={(e) => {
                  setCustomAmount(e.target.value);
                  clearError();
                }}
                placeholder={`${limits.min} – ${limits.max}`}
                className="w-full rounded-xl border border-[#E7E0D5] bg-[#FAF7F2]/70 py-2.5 pl-8 pr-4 font-mono text-sm font-medium text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#B45309] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#B45309]/15 dark:border-[#2E2A25] dark:bg-[#151412] dark:text-[#F5EFE6] dark:placeholder:text-[#6B655E] dark:focus:border-[#D97706] dark:focus:bg-[#1C1A17] dark:focus:ring-[#D97706]/20"
              />
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-[#78716C] dark:text-[#8C857D]">
              Range: {formatMoney(limits.min * 100, currency)} – {formatMoney(limits.max * 100, currency)}
            </p>
          </div>
        )}
      </div>

      {/* Guest Fields */}
      <div className="mt-5 space-y-3.5">
        <div>
          <label
            htmlFor="supporter-name-input"
            className="block text-xs font-medium text-[#57534E] dark:text-[#A8A29E]"
          >
            Name <span className="font-normal text-[#78716C] dark:text-[#8C857D]">(optional)</span>
          </label>
          <input
            id="supporter-name-input"
            type="text"
            maxLength={NAME_MAX_LENGTH}
            autoComplete="name"
            value={supporterName}
            onChange={(e) => setSupporterName(e.target.value)}
            placeholder="Your name or @handle"
            className="mt-1.5 w-full rounded-xl border border-[#E7E0D5] bg-[#FAF7F2]/70 px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] transition-colors focus:border-[#B45309] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#B45309]/15 dark:border-[#2E2A25] dark:bg-[#151412] dark:text-[#F5EFE6] dark:placeholder:text-[#6B655E] dark:focus:border-[#D97706] dark:focus:bg-[#1C1A17] dark:focus:ring-[#D97706]/20"
          />
        </div>

        <div>
          <label
            htmlFor="supporter-email-input"
            className="block text-xs font-medium text-[#57534E] dark:text-[#A8A29E]"
          >
            Email for receipt{" "}
            <span className="font-normal text-[#78716C] dark:text-[#8C857D]">(optional, never shown publicly)</span>
          </label>
          <input
            id="supporter-email-input"
            type="email"
            autoComplete="email"
            value={supporterEmail}
            onChange={(e) => {
              setSupporterEmail(e.target.value);
              clearError();
            }}
            placeholder="you@example.com"
            className="mt-1.5 w-full rounded-xl border border-[#E7E0D5] bg-[#FAF7F2]/70 px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] transition-colors focus:border-[#B45309] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#B45309]/15 dark:border-[#2E2A25] dark:bg-[#151412] dark:text-[#F5EFE6] dark:placeholder:text-[#6B655E] dark:focus:border-[#D97706] dark:focus:bg-[#1C1A17] dark:focus:ring-[#D97706]/20"
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="supporter-message-input"
              className="block text-xs font-medium text-[#57534E] dark:text-[#A8A29E]"
            >
              Say something nice{" "}
              <span className="font-normal text-[#78716C] dark:text-[#8C857D]">(optional)</span>
            </label>
            <span
              aria-live="polite"
              className="font-mono text-[11px] text-[#78716C] dark:text-[#8C857D]"
            >
              {message.length}/{MESSAGE_MAX_LENGTH}
            </span>
          </div>
          <textarea
            id="supporter-message-input"
            rows={3}
            maxLength={MESSAGE_MAX_LENGTH}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share what helped you, or just say hi."
            className="mt-1.5 w-full resize-none rounded-xl border border-[#E7E0D5] bg-[#FAF7F2]/70 px-3.5 py-2.5 text-sm leading-relaxed text-[#1C1917] placeholder:text-[#A8A29E] transition-colors focus:border-[#B45309] focus:bg-[#FFFFFF] focus:outline-none focus:ring-2 focus:ring-[#B45309]/15 dark:border-[#2E2A25] dark:bg-[#151412] dark:text-[#F5EFE6] dark:placeholder:text-[#6B655E] dark:focus:border-[#D97706] dark:focus:bg-[#1C1A17] dark:focus:ring-[#D97706]/20"
          />
        </div>

        <label
          htmlFor="supporter-private-checkbox"
          className="flex cursor-pointer items-center gap-2.5 select-none text-xs text-[#57534E] dark:text-[#A8A29E]"
        >
          <input
            id="supporter-private-checkbox"
            type="checkbox"
            checked={isPrivate}
            onChange={(e) => setIsPrivate(e.target.checked)}
            className="h-4 w-4 rounded border-[#D5C9B6] text-[#B45309] accent-[#B45309] focus:ring-2 focus:ring-[#B45309]/30 dark:border-[#3E372F] dark:accent-[#D97706]"
          />
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3 w-3 text-[#78716C] dark:text-[#8C857D]" strokeWidth={1.75} aria-hidden="true" />
            Keep my message private
          </span>
        </label>
      </div>

      {/* Inline error or developer setup hint */}
      {errorMessage ? (
        <div
          id="tip-form-error"
          role="alert"
          className={`mt-4 flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-xs leading-relaxed ${
            isSetupHint
              ? "border-[#E7DCC9] bg-[#FBF6EC] text-[#6E4B1B] dark:border-[#3D301C] dark:bg-[#221B11] dark:text-[#DFC08F]"
              : "border-[#E5C9C5] bg-[#FDF4F3] text-[#8B322A] dark:border-[#4A2724] dark:bg-[#261615] dark:text-[#F0ABA5]"
          }`}
        >
          {isSetupHint ? (
            <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          )}
          <div>
            <p>{errorMessage}</p>
            {isSetupHint ? (
              <p className="mt-1.5 font-mono text-[11px] opacity-85">
                Required env: DATABASE_URL, RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, NEXT_PUBLIC_RAZORPAY_KEY_ID
              </p>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Submit */}
      <button
        id="tip-submit-btn"
        type="submit"
        disabled={isBusy}
        className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#B45309] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#92400E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-65 dark:bg-[#D97706] dark:text-[#12110F] dark:hover:bg-[#F59E0B] dark:focus-visible:ring-[#F59E0B]/50 dark:focus-visible:ring-offset-[#1C1A17]"
      >
        {isBusy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} aria-hidden="true" />
            {status === "verifying" ? "Verifying payment..." : "Opening checkout..."}
          </>
        ) : (
          <>
            Support {activeAmountMinor > 0 ? formatMoney(activeAmountMinor, currency) : ""}
          </>
        )}
      </button>

      {/* Honest payment method note */}
      <p className="mt-3.5 flex items-center justify-center gap-1.5 text-center text-[11px] leading-relaxed text-[#78716C] dark:text-[#8C857D]">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span>Supports UPI, Indian cards &amp; netbanking via Razorpay. No account required.</span>
      </p>
    </form>
  );
}
