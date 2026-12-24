"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Database,
  Download,
  Eye,
  EyeOff,
  Lock,
  LockOpen,
  LogOut,
  RefreshCw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { formatMoney, formatRelativeTime } from "@/lib/format";
import type { AdminTip, TipStats } from "@/lib/tips-service";

type StatusFilter = "" | "paid" | "created" | "failed";

interface AdminDashboardProps {
  initialAuthenticated: boolean;
  initialTips: AdminTip[];
  initialStats: TipStats;
  initialDatabaseConfigured: boolean;
  unitSingular: string;
  unitPlural: string;
  usdEnabled: boolean;
  siteName: string;
}

const EMPTY_STATS: TipStats = {
  totalCount: 0,
  totalInrMinor: 0,
  totalUsdMinor: 0,
  totalUnits: 0,
};

const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: "", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "created", label: "Pending" },
  { value: "failed", label: "Failed" },
];

function formatExactDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function StatusPill({ status }: { status: AdminTip["status"] }) {
  if (status === "paid") {
    return (
      <span className="inline-flex items-center rounded-full border border-emerald-700/20 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300">
        Paid
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="inline-flex items-center rounded-full border border-red-700/20 bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-800 dark:border-red-500/30 dark:bg-red-950/40 dark:text-red-300">
        Failed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full border border-amber-700/25 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300">
      Pending
    </span>
  );
}

export function AdminDashboard({
  initialAuthenticated,
  initialTips,
  initialStats,
  initialDatabaseConfigured,
  unitSingular,
  unitPlural,
  usdEnabled,
  siteName,
}: AdminDashboardProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [tips, setTips] = useState<AdminTip[]>(initialTips);
  const [stats, setStats] = useState<TipStats>(initialStats);
  const [databaseConfigured, setDatabaseConfigured] = useState(initialDatabaseConfigured);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("");
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyTipId, setBusyTipId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const skipInitialFetchRef = useRef(initialAuthenticated);
  const fetchAbortRef = useRef<AbortController | null>(null);

  const fetchTips = useCallback(async (status: StatusFilter, query: string) => {
    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;

    setLoading(true);
    setActionError(null);

    try {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      if (query.trim()) params.set("q", query.trim());

      const qs = params.toString();
      const response = await fetch(`/api/admin/tips${qs ? `?${qs}` : ""}`, {
        method: "GET",
        cache: "no-store",
        signal: controller.signal,
      });

      if (response.status === 401) {
        setAuthenticated(false);
        setTips([]);
        setStats(EMPTY_STATS);
        setLoginError("Your session expired. Please sign in again.");
        return;
      }

      if (!response.ok) {
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.error || "Failed to load tips.");
      }

      const data = (await response.json()) as {
        tips: AdminTip[];
        stats: TipStats;
        databaseConfigured: boolean;
      };

      setTips(data.tips);
      setStats(data.stats);
      setDatabaseConfigured(data.databaseConfigured);
    } catch (error) {
      if ((error as { name?: string })?.name === "AbortError") return;
      setActionError(
        error instanceof Error ? error.message : "Could not refresh tips."
      );
    } finally {
      if (fetchAbortRef.current === controller) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    if (skipInitialFetchRef.current) {
      skipInitialFetchRef.current = false;
      return;
    }

    const timer = setTimeout(() => {
      void fetchTips(statusFilter, searchInput);
    }, 250);

    return () => clearTimeout(timer);
  }, [authenticated, statusFilter, searchInput, fetchTips]);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginError(null);

    if (!password.trim()) {
      setLoginError("Please enter the admin password.");
      return;
    }

    setLoginLoading(true);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setLoginError(payload?.error || "Sign-in failed. Please try again.");
        return;
      }

      setPassword("");
      skipInitialFetchRef.current = false;
      setAuthenticated(true);
      await fetchTips("", "");
    } catch {
      setLoginError("Network error while signing in. Please try again.");
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleLogout() {
    setSigningOut(true);
    setActionError(null);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      fetchAbortRef.current?.abort();
      setSigningOut(false);
      setAuthenticated(false);
      setTips([]);
      setStats(EMPTY_STATS);
      setStatusFilter("");
      setSearchInput("");
      setConfirmDeleteId(null);
    }
  }

  async function handleToggleFlag(
    tip: AdminTip,
    field: "isHidden" | "isPrivate"
  ) {
    setBusyTipId(tip.id);
    setActionError(null);

    const nextValue = !tip[field];

    try {
      const response = await fetch(`/api/admin/tips/${tip.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: nextValue }),
      });

      if (response.status === 401) {
        setAuthenticated(false);
        setTips([]);
        setStats(EMPTY_STATS);
        setLoginError("Your session expired. Please sign in again.");
        return;
      }

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to update tip.");
      }

      const updated = payload.tip as AdminTip;
      setTips((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Could not update tip."
      );
    } finally {
      setBusyTipId(null);
    }
  }

  async function handleDelete(tipId: string) {
    setBusyTipId(tipId);
    setActionError(null);

    try {
      const response = await fetch(`/api/admin/tips/${tipId}`, {
        method: "DELETE",
      });

      if (response.status === 401) {
        setAuthenticated(false);
        setTips([]);
        setStats(EMPTY_STATS);
        setLoginError("Your session expired. Please sign in again.");
        return;
      }

      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(payload?.error || "Failed to delete tip.");
      }

      setConfirmDeleteId(null);
      await fetchTips(statusFilter, searchInput);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Could not delete tip."
      );
    } finally {
      setBusyTipId(null);
    }
  }

  if (!authenticated) {
    return (
      <section className="mx-auto flex min-h-[calc(100vh-14rem)] w-full max-w-md flex-col justify-center px-4 py-16">
        <div className="rounded-2xl border border-[#E7E0D5] bg-white p-7 shadow-sm dark:border-[#2E2A25] dark:bg-[#1C1A17]">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7E0D5] bg-[#FAF7F2] text-[#B45309] dark:border-[#2E2A25] dark:bg-[#12110F] dark:text-[#F59E0B]">
            <Lock className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </div>

          <h1 className="mt-5 text-xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F5EFE6]">
            Admin Sign In
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
            Enter the admin password to view supporter receipts, moderate notes,
            and export CSV reports for {siteName}.
          </p>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-medium text-[#1C1917] dark:text-[#F5EFE6]"
              >
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  autoFocus
                  placeholder="Enter ADMIN_PASSWORD"
                  className="w-full rounded-lg border border-[#E7E0D5] bg-[#FAF7F2] px-3.5 py-2.5 pr-10 text-sm text-[#1C1917] placeholder:text-[#78716C]/70 focus:border-[#B45309] focus:outline-none focus:ring-2 focus:ring-[#B45309]/20 dark:border-[#2E2A25] dark:bg-[#12110F] dark:text-[#F5EFE6] dark:placeholder:text-[#78716C] dark:focus:border-[#F59E0B] dark:focus:ring-[#F59E0B]/20"
                />
                <button
                  id="admin-toggle-password"
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-[#57534E] transition-colors hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5EFE6]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {loginError ? (
              <p
                id="admin-login-error"
                role="alert"
                className="rounded-lg border border-red-700/20 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-500/30 dark:bg-red-950/35 dark:text-red-300"
              >
                {loginError}
              </p>
            ) : null}

            <button
              id="admin-login-submit"
              type="submit"
              disabled={loginLoading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#B45309] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#92400E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B45309]/40 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#D97706] dark:hover:bg-[#B45309]"
            >
              {loginLoading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Signing in...
                </>
              ) : (
                "Sign in"
              )}
            </button>
          </form>

          <div className="mt-6 border-t border-[#E7E0D5] pt-4 dark:border-[#2E2A25]">
            <Link
              id="admin-back-home"
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] transition-colors hover:text-[#B45309] dark:text-[#A8A29E] dark:hover:text-[#F59E0B]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to public page
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="flex flex-col gap-4 border-b border-[#E7E0D5] pb-6 sm:flex-row sm:items-end sm:justify-between dark:border-[#2E2A25]">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57534E] transition-colors hover:text-[#B45309] dark:text-[#A8A29E] dark:hover:text-[#F59E0B]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to {siteName}
          </Link>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#1C1917] sm:text-3xl dark:text-[#F5EFE6]">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#57534E] dark:text-[#A8A29E]">
            Review tips, moderate public notes, and export transaction records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="admin-refresh"
            type="button"
            onClick={() => void fetchTips(statusFilter, searchInput)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E0D5] bg-white px-3 py-2 text-sm font-medium text-[#1C1917] transition-colors hover:border-[#B45309]/40 hover:text-[#B45309] disabled:opacity-60 dark:border-[#2E2A25] dark:bg-[#1C1A17] dark:text-[#F5EFE6] dark:hover:border-[#F59E0B]/40 dark:hover:text-[#F59E0B]"
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Refresh
          </button>

          <a
            id="admin-export-csv"
            href="/api/admin/export"
            download="tips-export.csv"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E0D5] bg-white px-3 py-2 text-sm font-medium text-[#1C1917] transition-colors hover:border-[#B45309]/40 hover:text-[#B45309] dark:border-[#2E2A25] dark:bg-[#1C1A17] dark:text-[#F5EFE6] dark:hover:border-[#F59E0B]/40 dark:hover:text-[#F59E0B]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </a>

          <button
            id="admin-logout"
            type="button"
            onClick={() => void handleLogout()}
            disabled={signingOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7E0D5] bg-[#FAF7F2] px-3 py-2 text-sm font-medium text-[#57534E] transition-colors hover:border-red-700/30 hover:text-red-700 disabled:opacity-60 dark:border-[#2E2A25] dark:bg-[#12110F] dark:text-[#A8A29E] dark:hover:border-red-500/40 dark:hover:text-red-400"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            {signingOut ? "Signing out..." : "Sign out"}
          </button>
        </div>
      </div>

      {!databaseConfigured ? (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-700/25 bg-amber-50/80 p-4 text-sm text-[#1C1917] dark:border-amber-500/30 dark:bg-amber-950/25 dark:text-[#F5EFE6]">
          <Database
            className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309] dark:text-[#F59E0B]"
            aria-hidden="true"
          />
          <div>
            <p className="font-medium">Database not configured</p>
            <p className="mt-1 text-xs leading-relaxed text-[#57534E] dark:text-[#A8A29E]">
              Set <code className="font-mono">DATABASE_URL</code> in your environment
              and run <code className="font-mono">npm run db:push</code> to persist
              and manage tips.
            </p>
          </div>
        </div>
      ) : null}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E7E0D5] bg-white p-4 dark:border-[#2E2A25] dark:bg-[#1C1A17]">
          <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
            Total Paid Tips
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F5EFE6]">
            {stats.totalCount}
          </p>
        </div>

        <div className="rounded-xl border border-[#E7E0D5] bg-white p-4 dark:border-[#2E2A25] dark:bg-[#1C1A17]">
          <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
            INR Received
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F5EFE6]">
            {formatMoney(stats.totalInrMinor, "INR")}
          </p>
        </div>

        <div className="rounded-xl border border-[#E7E0D5] bg-white p-4 dark:border-[#2E2A25] dark:bg-[#1C1A17]">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
              USD Received
            </p>
            {!usdEnabled ? (
              <span className="font-mono text-[10px] text-[#78716C] dark:text-[#8C857D]">
                INR fallback
              </span>
            ) : null}
          </div>
          <p className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F5EFE6]">
            {formatMoney(stats.totalUsdMinor, "USD")}
          </p>
        </div>

        <div className="rounded-xl border border-[#E7E0D5] bg-white p-4 dark:border-[#2E2A25] dark:bg-[#1C1A17]">
          <p className="text-xs font-medium text-[#57534E] dark:text-[#A8A29E]">
            Total {unitPlural.charAt(0).toUpperCase() + unitPlural.slice(1)}
          </p>
          <p className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-[#1C1917] dark:text-[#F5EFE6]">
            {stats.totalUnits}
          </p>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Filter tips by status"
          className="inline-flex w-fit items-center rounded-lg border border-[#E7E0D5] bg-white p-1 dark:border-[#2E2A25] dark:bg-[#1C1A17]"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value || "all"}
                id={`admin-filter-${tab.value || "all"}`}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.value)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-[#B45309] text-white dark:bg-[#D97706] dark:text-[#12110F]"
                    : "text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E] dark:hover:text-[#F5EFE6]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78716C]"
            aria-hidden="true"
          />
          <input
            id="admin-search"
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                void fetchTips(statusFilter, searchInput);
              }
            }}
            placeholder="Search name, email, note, order ID..."
            aria-label="Search tips"
            className="w-full rounded-lg border border-[#E7E0D5] bg-white py-2 pl-9 pr-3 text-sm text-[#1C1917] placeholder:text-[#78716C]/80 focus:border-[#B45309] focus:outline-none focus:ring-2 focus:ring-[#B45309]/20 dark:border-[#2E2A25] dark:bg-[#1C1A17] dark:text-[#F5EFE6] dark:focus:border-[#F59E0B] dark:focus:ring-[#F59E0B]/20"
          />
        </div>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-red-700/20 bg-red-50 px-3.5 py-2.5 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-950/35 dark:text-red-300"
        >
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            aria-label="Dismiss error"
            className="text-red-700 hover:opacity-75 dark:text-red-300"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <div className="mt-4 overflow-hidden rounded-xl border border-[#E7E0D5] bg-white dark:border-[#2E2A25] dark:bg-[#1C1A17]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#E7E0D5] bg-[#FAF7F2] text-xs font-medium uppercase tracking-wide text-[#57534E] dark:border-[#2E2A25] dark:bg-[#161411] dark:text-[#A8A29E]">
                <th className="px-4 py-3">Date &amp; ID</th>
                <th className="px-4 py-3">Supporter</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Units</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Message</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E0D5] dark:divide-[#2E2A25]">
              {tips.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-12 text-center text-sm text-[#57534E] dark:text-[#A8A29E]"
                  >
                    {loading
                      ? "Loading tips..."
                      : databaseConfigured
                        ? "No tips match the current filter."
                        : "Connect a database to start recording tips."}
                  </td>
                </tr>
              ) : (
                tips.map((tip) => {
                  const isBusy = busyTipId === tip.id;
                  const confirmingDelete = confirmDeleteId === tip.id;
                  const converted = tip.displayCurrency !== tip.currency;
                  const displayDate = tip.paidAt || tip.createdAt;

                  return (
                    <tr
                      key={tip.id}
                      className={`align-top transition-colors hover:bg-[#FAF7F2]/70 dark:hover:bg-[#161411]/70 ${
                        tip.isHidden ? "opacity-75" : ""
                      }`}
                    >
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <p
                          className="text-xs font-medium text-[#1C1917] dark:text-[#F5EFE6]"
                          title={formatExactDate(displayDate)}
                        >
                          {formatRelativeTime(displayDate)}
                        </p>
                        <p
                          className="mt-1 font-mono text-[11px] text-[#78716C] dark:text-[#8C857D]"
                          title={tip.razorpayOrderId}
                        >
                          {tip.razorpayOrderId}
                        </p>
                        {tip.razorpayPaymentId ? (
                          <p
                            className="font-mono text-[11px] text-[#78716C] dark:text-[#8C857D]"
                            title={tip.razorpayPaymentId}
                          >
                            {tip.razorpayPaymentId}
                          </p>
                        ) : null}
                      </td>

                      <td className="max-w-[180px] px-4 py-3.5">
                        <p className="truncate font-medium text-[#1C1917] dark:text-[#F5EFE6]">
                          {tip.supporterName || "Anonymous"}
                        </p>
                        {tip.supporterEmail ? (
                          <p
                            className="mt-0.5 truncate text-xs text-[#57534E] dark:text-[#A8A29E]"
                            title={tip.supporterEmail}
                          >
                            {tip.supporterEmail}
                          </p>
                        ) : (
                          <p className="mt-0.5 text-xs text-[#78716C] dark:text-[#8C857D]">
                            No email
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <p className="font-mono font-medium text-[#1C1917] dark:text-[#F5EFE6]">
                          {formatMoney(tip.amount, tip.currency)}
                        </p>
                        {converted ? (
                          <p className="mt-0.5 font-mono text-[11px] text-[#78716C] dark:text-[#8C857D]">
                            from {formatMoney(tip.displayAmount, tip.displayCurrency)}
                          </p>
                        ) : null}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-[#57534E] dark:text-[#A8A29E]">
                        {tip.units
                          ? `${tip.units} ${tip.units === 1 ? unitSingular : unitPlural}`
                          : "Custom"}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs uppercase text-[#57534E] dark:text-[#A8A29E]">
                        {tip.paymentMethod || "—"}
                      </td>

                      <td className="max-w-[260px] px-4 py-3.5">
                        {tip.message ? (
                          <p className="break-words text-xs leading-relaxed text-[#3A3530] dark:text-[#D6D0C7]">
                            {tip.message}
                          </p>
                        ) : (
                          <p className="text-xs italic text-[#78716C] dark:text-[#8C857D]">
                            No message
                          </p>
                        )}
                        {(tip.isPrivate || tip.isHidden) ? (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {tip.isPrivate ? (
                              <span className="inline-flex items-center gap-1 rounded border border-[#E7E0D5] bg-[#FAF7F2] px-1.5 py-0.5 text-[10px] font-medium text-[#57534E] dark:border-[#2E2A25] dark:bg-[#12110F] dark:text-[#A8A29E]">
                                <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                                Private
                              </span>
                            ) : null}
                            {tip.isHidden ? (
                              <span className="inline-flex items-center gap-1 rounded border border-amber-700/20 bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/35 dark:text-amber-300">
                                <EyeOff className="h-2.5 w-2.5" aria-hidden="true" />
                                Hidden
                              </span>
                            ) : null}
                          </div>
                        ) : null}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5">
                        <StatusPill status={tip.status} />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        {confirmingDelete ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              id={`admin-confirm-delete-${tip.id}`}
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleDelete(tip.id)}
                              className="inline-flex items-center gap-1 rounded-md bg-red-700 px-2 py-1 text-xs font-medium text-white transition-colors hover:bg-red-800 disabled:opacity-60"
                            >
                              <Check className="h-3 w-3" aria-hidden="true" />
                              Confirm
                            </button>
                            <button
                              id={`admin-cancel-delete-${tip.id}`}
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(null)}
                              className="inline-flex items-center rounded-md border border-[#E7E0D5] px-2 py-1 text-xs font-medium text-[#57534E] hover:text-[#1C1917] dark:border-[#2E2A25] dark:text-[#A8A29E] dark:hover:text-[#F5EFE6]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              id={`admin-toggle-hidden-${tip.id}`}
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleToggleFlag(tip, "isHidden")}
                              title={
                                tip.isHidden
                                  ? "Show on public supporter wall"
                                  : "Hide from public supporter wall"
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-[#E7E0D5] px-2 py-1 text-xs font-medium text-[#57534E] transition-colors hover:border-[#B45309]/40 hover:text-[#1C1917] disabled:opacity-50 dark:border-[#2E2A25] dark:text-[#A8A29E] dark:hover:border-[#F59E0B]/40 dark:hover:text-[#F5EFE6]"
                            >
                              {tip.isHidden ? (
                                <>
                                  <Eye className="h-3 w-3" aria-hidden="true" />
                                  Show
                                </>
                              ) : (
                                <>
                                  <EyeOff className="h-3 w-3" aria-hidden="true" />
                                  Hide
                                </>
                              )}
                            </button>

                            <button
                              id={`admin-toggle-private-${tip.id}`}
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleToggleFlag(tip, "isPrivate")}
                              title={
                                tip.isPrivate
                                  ? "Make note visible on public wall"
                                  : "Mark note private"
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-[#E7E0D5] px-2 py-1 text-xs font-medium text-[#57534E] transition-colors hover:border-[#B45309]/40 hover:text-[#1C1917] disabled:opacity-50 dark:border-[#2E2A25] dark:text-[#A8A29E] dark:hover:border-[#F59E0B]/40 dark:hover:text-[#F5EFE6]"
                            >
                              {tip.isPrivate ? (
                                <>
                                  <LockOpen className="h-3 w-3" aria-hidden="true" />
                                  Public
                                </>
                              ) : (
                                <>
                                  <Lock className="h-3 w-3" aria-hidden="true" />
                                  Private
                                </>
                              )}
                            </button>

                            <button
                              id={`admin-delete-${tip.id}`}
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmDeleteId(tip.id)}
                              aria-label="Delete tip"
                              title="Delete tip record"
                              className="inline-flex items-center rounded-md border border-[#E7E0D5] p-1 text-[#57534E] transition-colors hover:border-red-700/40 hover:text-red-700 disabled:opacity-50 dark:border-[#2E2A25] dark:text-[#A8A29E] dark:hover:border-red-500/40 dark:hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <p className="mt-3 text-xs text-[#78716C] dark:text-[#8C857D]">
        Showing {tips.length} {tips.length === 1 ? "record" : "records"}. Paid
        summary totals reflect all captured tips across statuses.
      </p>
    </section>
  );
}
