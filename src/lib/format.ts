import type { SupportedCurrency } from "@/config/site";

/**
 * Formats all-lowercase or all-uppercase display names into clean Title Case
 * (e.g. "uday singh" -> "Uday Singh") while preserving intentional mixed-case
 * brand or creator names (e.g. "TorrentX", "iPhone", "McDonald").
 */
export function formatDisplayName(name: string | null | undefined): string {
  const trimmed = name?.trim() ?? "";
  if (!trimmed) return "";

  const isAllLower = trimmed === trimmed.toLowerCase();
  const isAllUpper = trimmed === trimmed.toUpperCase();
  if (!isAllLower && !isAllUpper) {
    return trimmed;
  }

  return trimmed
    .toLowerCase()
    .replace(/\b([a-z])/g, (ch) => ch.toUpperCase());
}

/**
 * Formats an integer amount in smallest currency unit (paise / cents) for display.
 */
export function formatMoney(
  amountMinor: number,
  currency: SupportedCurrency
): string {
  const amountMajor = amountMinor / 100;
  const isWhole = Number.isInteger(amountMajor);
  const locale = currency === "INR" ? "en-IN" : "en-US";

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: isWhole ? 0 : 2,
    maximumFractionDigits: isWhole ? 0 : 2,
  }).format(amountMajor);
}

/**
 * Formats a timestamp relative to now (e.g. "just now", "5m ago", "2d ago").
 */
export function formatRelativeTime(date: string | Date): string {
  const target = date instanceof Date ? date : new Date(date);
  const timestamp = target.getTime();
  if (Number.isNaN(timestamp)) {
    return "";
  }

  const diffSeconds = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSeconds < 10) {
    return "just now";
  }
  if (diffSeconds < 60) {
    return `${diffSeconds}s ago`;
  }

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return `${diffDays}d ago`;
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(target);
}

const FORMULA_PREFIX_RE = /^[=+\-@\t\r]/;

/**
 * Escapes a value for safe CSV export and neutralizes spreadsheet formula injection.
 */
export function sanitizeCsvCell(value: unknown): string {
  let raw: string;
  if (value === null || value === undefined) {
    raw = "";
  } else if (value instanceof Date) {
    raw = Number.isNaN(value.getTime()) ? "" : value.toISOString();
  } else {
    raw = String(value);
  }

  const needsFormulaGuard = FORMULA_PREFIX_RE.test(raw);
  const neutralized = needsFormulaGuard ? `'${raw}` : raw;
  const escaped = neutralized.replace(/"/g, '""');

  if (needsFormulaGuard || /[",\r\n]/.test(neutralized)) {
    return `"${escaped}"`;
  }

  return escaped;
}
