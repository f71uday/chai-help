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
  Loader2,
  LogOut,
  RefreshCw,
  Search,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import { formatMoney, formatRelativeTime } from "@/lib/format";
import type { AdminCreatorSummary, CreatorPayoutRecord } from "@/lib/creators-service";
import type { AdminTip, TipStats } from "@/lib/tips-service";

type StatusFilter = "" | "paid" | "created" | "failed";
type AdminTab = "tips" | "creators";

type AdminPayoutRow = CreatorPayoutRecord & {
  creatorName: string;
  creatorUsername: string | null;
};

interface AdminDashboardProps {
  initialAuthenticated: boolean;
  initialTips: AdminTip[];
  initialStats: TipStats;
  initialCreators: AdminCreatorSummary[];
  initialPayouts: AdminPayoutRow[];
  initialDatabaseConfigured: boolean;
  unitSingular: string;
  unitPlural: string;
  usdEnabled: boolean;
  siteName: string;
}

const STATUS_TABS: Array<{ value: StatusFilter; label: string }> = [
  { value: "", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "created", label: "Pending" },
  { value: "failed", label: "Failed" },
];

function StatusPill({ status }: { status: AdminTip["status"] }) {
  if (status === "paid") {
    return (
      <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
        Paid
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-bold text-red-700 dark:bg-red-950/40 dark:text-red-300">
        Failed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
      Pending
    </span>
  );
}

export function AdminDashboard({
  initialAuthenticated,
  initialTips,
  initialStats,
  initialCreators,
  initialPayouts,
  initialDatabaseConfigured,
  unitSingular,
  unitPlural,
  siteName,
}: AdminDashboardProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [tab, setTab] = useState<AdminTab>("tips");
  const [tips, setTips] = useState<AdminTip[]>(initialTips);
  const [stats, setStats] = useState<TipStats>(initialStats);
  const [creators, setCreators] = useState<AdminCreatorSummary[]>(initialCreators);
  const [payouts, setPayouts] = useState<AdminPayoutRow[]>(initialPayouts);
  const [databaseConfigured, setDatabaseConfigured] = useState(
    initialDatabaseConfigured
  );

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("");
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyTipId, setBusyTipId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [payoutRefByCreator, setPayoutRefByCreator] = useState<Record<string, string>>(
    {}
  );
  const [payingCreatorId, setPayingCreatorId] = useState<string | null>(null);

  const skipInitialFetchRef = useRef(initialAuthenticated);

  const fetchTips = useCallback(async (status: StatusFilter, query: string) => {
    setLoading(true);
    setActionError(null);
    try {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`/api/admin/tips?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      setTips(data.tips ?? []);
      if (data.stats) setStats(data.stats);
      setDatabaseConfigured(Boolean(data.databaseConfigured));
    } catch {
      setActionError("Could not load tips.");
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCreatorsAndPayouts = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/payouts", { cache: "no-store" });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      setCreators(data.creators ?? []);
      setPayouts(data.payouts ?? []);
    } catch {
      setActionError("Could not load creators & payouts.");
    }
  }, []);

  useEffect(() => {
    if (!authenticated) return;
    if (skipInitialFetchRef.current) {
      skipInitialFetchRef.current = false;
      return;
    }
    fetchTips(statusFilter, searchInput);
  }, [authenticated, statusFilter, searchInput, fetchTips]);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginLoading(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setLoginError(data.error || "Invalid password.");
        return;
      }
      setPassword("");
      setAuthenticated(true);
      await Promise.all([fetchTips("", ""), fetchCreatorsAndPayouts()]);
    } catch {
      setLoginError("Could not reach server.");
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setTips([]);
    setCreators([]);
    setPayouts([]);
  }

  async function handleToggleHidden(tip: AdminTip) {
    setBusyTipId(tip.id);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/tips/${tip.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isHidden: !tip.isHidden }),
      });
      if (!res.ok) throw new Error();
      const data = (await res.json()) as { tip: AdminTip };
      setTips((prev) => prev.map((t) => (t.id === tip.id ? data.tip : t)));
    } catch {
      setActionError("Could not update tip visibility.");
    } finally {
      setBusyTipId(null);
    }
  }

  async function handleDeleteTip(id: string) {
    setBusyTipId(id);
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/tips/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setTips((prev) => prev.filter((t) => t.id !== id));
      setConfirmDeleteId(null);
    } catch {
      setActionError("Could not delete tip.");
    } finally {
      setBusyTipId(null);
    }
  }

  async function handleRecordPayout(creator: AdminCreatorSummary) {
    setPayingCreatorId(creator.id);
    setActionError(null);
    try {
      const res = await fetch("/api/admin/payouts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creatorId: creator.id,
          reference: payoutRefByCreator[creator.id] || undefined,
          markPaidImmediately: true,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setActionError(data.error || "Could not record payout.");
        return;
      }
      setPayoutRefByCreator((prev) => ({ ...prev, [creator.id]: "" }));
      await fetchCreatorsAndPayouts();
    } catch {
      setActionError("Network error while recording payout.");
    } finally {
      setPayingCreatorId(null);
    }
  }

  if (!authenticated) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col justify-center px-4 py-16 sm:py-24">
        <Link
          href="/"
          className="mb-8 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-[#666666] hover:text-[#222222] dark:text-[#A9A69E] dark:hover:text-[#F5F4F0]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back home
        </Link>

        <form
          onSubmit={handleLogin}
          className="rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] p-7 shadow-sm shadow-black/[0.04] dark:border-[#332920] dark:bg-[#1E1813] dark:shadow-none"
        >
          <h1 className="text-xl font-extrabold text-[#222222] dark:text-[#F5F4F0]">
            Platform Admin
          </h1>
          <p className="mt-1 text-xs text-[#666666] dark:text-[#A9A69E]">
            Sign in with <code>ADMIN_PASSWORD</code> to manage {siteName} tips and creator payouts.
          </p>

          <div className="mt-5 relative">
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Admin password"
              required
              className="w-full rounded-2xl border border-[#EDE0CE] bg-[#FBF5EC] px-4 py-3 pr-11 text-sm text-[#222222] focus:border-[#222222] focus:bg-[#FFFFFF] focus:outline-none dark:border-[#332920] dark:bg-[#14100D] dark:text-[#F5F4F0]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#888888] hover:text-[#222222] dark:hover:text-[#F5F4F0]"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>

          {loginError ? (
            <p className="mt-3 text-xs font-semibold text-red-600 dark:text-red-400">
              {loginError}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loginLoading}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#A8541A] px-5 py-3 text-sm font-extrabold text-[#FFFFFF] hover:bg-[#8F4513] disabled:opacity-60"
          >
            {loginLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Sign in
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#222222] dark:text-[#F5F4F0]">
            Platform Admin
          </h1>
          <p className="text-xs text-[#666666] dark:text-[#A9A69E]">
            Moderate tips, view creator balances, and record payouts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href="/api/admin/export"
            download="tips-export.csv"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#FBF5EC] px-4 py-2 text-xs font-bold text-[#222222] ring-1 ring-inset ring-[#EDE0CE] hover:bg-[#F2EFE7] dark:bg-[#1E1813] dark:text-[#F5F4F0] dark:ring-[#332920]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
          <button
            type="button"
            onClick={() => {
              fetchTips(statusFilter, searchInput);
              fetchCreatorsAndPayouts();
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EDE0CE] px-3.5 py-2 text-xs font-semibold text-[#555555] hover:text-[#222222] dark:border-[#332920] dark:text-[#A9A69E] dark:hover:text-[#F5F4F0]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#EDE0CE] px-3.5 py-2 text-xs font-semibold text-[#555555] hover:text-[#222222] dark:border-[#332920] dark:text-[#A9A69E] dark:hover:text-[#F5F4F0]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </div>

      {!databaseConfigured ? (
        <div className="mt-6 flex items-center gap-2.5 rounded-2xl bg-[#FBF3E7] px-4 py-3 text-xs font-medium text-[#7A3B12] ring-1 ring-inset ring-[#E6CCB0] dark:bg-[#241B13] dark:text-[#F2B880] dark:ring-[#4A3422]">
          <Database className="h-4 w-4 shrink-0" />
          DATABASE_URL is not configured yet. Add it to .env to load creators, tips, and payouts.
        </div>
      ) : null}

      {/* Summary Cards */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] p-5 dark:border-[#332920] dark:bg-[#1E1813]">
          <p className="text-xs font-semibold text-[#666666] dark:text-[#A9A69E]">
            Total collected (INR)
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#222222] dark:text-[#F5F4F0]">
            {formatMoney(stats.totalInrMinor, "INR")}
          </p>
        </div>
        <div className="rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] p-5 dark:border-[#332920] dark:bg-[#1E1813]">
          <p className="text-xs font-semibold text-[#666666] dark:text-[#A9A69E]">
            Paid tips
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#222222] dark:text-[#F5F4F0]">
            {stats.totalCount} ({stats.totalUnits}{" "}
            {stats.totalUnits === 1 ? unitSingular : unitPlural})
          </p>
        </div>
        <div className="rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] p-5 dark:border-[#332920] dark:bg-[#1E1813]">
          <p className="text-xs font-semibold text-[#666666] dark:text-[#A9A69E]">
            Creators
          </p>
          <p className="mt-1.5 text-2xl font-extrabold text-[#222222] dark:text-[#F5F4F0]">
            {creators.length}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-[#EDE0CE] pb-4 dark:border-[#332920]">
        <button
          type="button"
          onClick={() => setTab("tips")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${
            tab === "tips"
              ? "bg-[#222222] text-[#FFFFFF] dark:bg-[#D98A42] dark:text-[#1A130D]"
              : "text-[#666666] hover:bg-[#FBF5EC] dark:text-[#A9A69E] dark:hover:bg-[#1E1813]"
          }`}
        >
          <Wallet className="h-4 w-4" />
          All Tips
        </button>
        <button
          type="button"
          onClick={() => setTab("creators")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-bold ${
            tab === "creators"
              ? "bg-[#222222] text-[#FFFFFF] dark:bg-[#D98A42] dark:text-[#1A130D]"
              : "text-[#666666] hover:bg-[#FBF5EC] dark:text-[#A9A69E] dark:hover:bg-[#1E1813]"
          }`}
        >
          <Users className="h-4 w-4" />
          Creators &amp; Payouts
        </button>
      </div>

      {actionError ? (
        <p className="mt-4 rounded-2xl bg-[#FEF2F2] px-4 py-3 text-xs font-semibold text-[#991B1B] dark:bg-[#2A1515] dark:text-[#FCA5A5]">
          {actionError}
        </p>
      ) : null}

      {tab === "tips" ? (
        <div className="mt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {STATUS_TABS.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setStatusFilter(t.value)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold ${
                    statusFilter === t.value
                      ? "bg-[#A8541A] text-[#FFFFFF]"
                      : "bg-[#FBF5EC] text-[#666666] dark:bg-[#1E1813] dark:text-[#A9A69E]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#888888]" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search supporter or order ID"
                className="w-full rounded-full border border-[#EDE0CE] bg-[#FBF5EC] py-2 pl-9 pr-4 text-xs text-[#222222] focus:border-[#222222] focus:outline-none dark:border-[#332920] dark:bg-[#1E1813] dark:text-[#F5F4F0]"
              />
            </div>
          </div>

          <div className="mt-4 overflow-x-auto rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] dark:border-[#332920] dark:bg-[#1E1813]">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="border-b border-[#EDE0CE] text-[#666666] dark:border-[#332920] dark:text-[#A9A69E]">
                <tr>
                  <th className="px-4 py-3 font-bold">Supporter</th>
                  <th className="px-4 py-3 font-bold">Creator</th>
                  <th className="px-4 py-3 font-bold">Amount</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold">When</th>
                  <th className="px-4 py-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE0CE] dark:divide-[#332920]">
                {tips.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-[#888888]">
                      No tips found.
                    </td>
                  </tr>
                ) : (
                  tips.map((tip) => (
                    <tr key={tip.id} className={tip.isHidden ? "opacity-55" : ""}>
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#222222] dark:text-[#F5F4F0]">
                          {tip.supporterName || "Someone"}
                        </p>
                        {tip.message ? (
                          <p className="mt-0.5 max-w-xs truncate text-[#666666] dark:text-[#A9A69E]">
                            {tip.message}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3 font-medium text-[#555555] dark:text-[#D6D3CB]">
                        {tip.creatorUsername ? `/${tip.creatorUsername}` : "—"}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-[#222222] dark:text-[#F5F4F0]">
                        {formatMoney(tip.amount, tip.currency)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill status={tip.status} />
                      </td>
                      <td className="px-4 py-3 text-[#666666] dark:text-[#A9A69E]">
                        {formatRelativeTime(tip.paidAt ?? tip.createdAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busyTipId === tip.id}
                            onClick={() => handleToggleHidden(tip)}
                            className="rounded-full border border-[#EDE0CE] px-2.5 py-1 text-[11px] font-semibold hover:bg-[#FBF5EC] dark:border-[#332920] dark:hover:bg-[#25241F]"
                          >
                            {tip.isHidden ? "Show" : "Hide"}
                          </button>
                          {confirmDeleteId === tip.id ? (
                            <button
                              type="button"
                              disabled={busyTipId === tip.id}
                              onClick={() => handleDeleteTip(tip.id)}
                              className="rounded-full bg-red-600 px-2.5 py-1 text-[11px] font-bold text-white"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(tip.id)}
                              className="rounded-full p-1.5 text-[#888888] hover:text-red-600"
                              aria-label="Delete tip"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          <div className="overflow-x-auto rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] dark:border-[#332920] dark:bg-[#1E1813]">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead className="border-b border-[#EDE0CE] text-[#666666] dark:border-[#332920] dark:text-[#A9A69E]">
                <tr>
                  <th className="px-4 py-3 font-bold">Creator</th>
                  <th className="px-4 py-3 font-bold">UPI ID</th>
                  <th className="px-4 py-3 font-bold">Gross / Net</th>
                  <th className="px-4 py-3 font-bold">Available</th>
                  <th className="px-4 py-3 font-bold text-right">Record Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE0CE] dark:divide-[#332920]">
                {creators.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-[#888888]">
                      No creators signed up yet.
                    </td>
                  </tr>
                ) : (
                  creators.map((c) => (
                    <tr key={c.id}>
                      <td className="px-4 py-3">
                        <p className="font-bold text-[#222222] dark:text-[#F5F4F0]">
                          {c.displayName}
                        </p>
                        <p className="text-[#666666] dark:text-[#A9A69E]">
                          {c.username ? `/${c.username}` : "Pending setup"} · {c.email}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[#444444] dark:text-[#D6D3CB]">
                        {c.payoutUpi || "—"}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#444444] dark:text-[#D6D3CB]">
                        {formatMoney(c.grossInrMinor, "INR")} /{" "}
                        {formatMoney(c.netInrMinor, "INR")}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-[#222222] dark:text-[#D98A42]">
                        {formatMoney(c.availableInrMinor, "INR")}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {c.availableInrMinor > 0 ? (
                          <div className="inline-flex items-center gap-2">
                            <input
                              type="text"
                              placeholder="UTR / ref"
                              value={payoutRefByCreator[c.id] ?? ""}
                              onChange={(e) =>
                                setPayoutRefByCreator((prev) => ({
                                  ...prev,
                                  [c.id]: e.target.value,
                                }))
                              }
                              className="w-28 rounded-full border border-[#EDE0CE] bg-[#FBF5EC] px-3 py-1 text-[11px] dark:border-[#332920] dark:bg-[#14100D]"
                            />
                            <button
                              type="button"
                              disabled={payingCreatorId === c.id}
                              onClick={() => handleRecordPayout(c)}
                              className="inline-flex items-center gap-1 rounded-full bg-[#A8541A] px-3 py-1 text-[11px] font-bold text-[#FFFFFF] hover:bg-[#8F4513] disabled:opacity-60"
                            >
                              <Check className="h-3 w-3" />
                              Mark paid
                            </button>
                          </div>
                        ) : (
                          <span className="text-[#888888]">Settled</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {payouts.length > 0 ? (
            <div className="rounded-3xl border border-[#EDE0CE] bg-[#FFFFFF] p-5 dark:border-[#332920] dark:bg-[#1E1813]">
              <h2 className="text-sm font-extrabold text-[#222222] dark:text-[#F5F4F0]">
                Recent payouts
              </h2>
              <ul className="mt-3 divide-y divide-[#EDE0CE] text-xs dark:divide-[#332920]">
                {payouts.map((p) => (
                  <li
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-2.5"
                  >
                    <span>
                      <strong>{p.creatorName}</strong>
                      {p.creatorUsername ? ` (/${p.creatorUsername})` : ""} ·{" "}
                      {formatMoney(p.amountMinor, "INR")}
                      {p.reference ? ` · Ref: ${p.reference}` : ""}
                    </span>
                    <span className="text-[#666666] dark:text-[#A9A69E]">
                      {p.status.toUpperCase()} · {formatRelativeTime(p.paidAt ?? p.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
