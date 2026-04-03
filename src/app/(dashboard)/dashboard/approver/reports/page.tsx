"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { useRefreshOnPageShow } from "@/hooks/useRefreshOnPageShow";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { BarChart3, TrendingUp, FileText, CheckCircle2, XCircle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("access_token") ?? "" : "";
}

interface Summary {
  total: number;
  approved: number;
  rejected: number;
  pending: number;
  inProgress: number;
  thisMonth: number;
  thisYear: number;
}

interface ReportData {
  summary: Summary;
  byStatus: { status: string; count: number }[];
  byImportExport: { type: string; count: number }[];
  monthlySeries: { month: string; count: number }[];
  topHsChapters: { chapter: string; count: number }[];
}

const STATUS_COLORS = [
  "#1d4ed8", "#16a34a", "#dc2626", "#f59e0b", "#7c3aed",
  "#0891b2", "#be185d", "#65a30d", "#b45309", "#64748b",
];

const IMPORT_EXPORT_COLORS = ["#3b82f6", "#f97316", "#6b7280"];

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  color: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
      <div className={`rounded-lg p-2.5 ${color}`}>
        <Icon size={20} className="text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{value}</p>
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{label}</p>
      </div>
    </div>
  );
}

export default function ReportsPage() {
  const router = useRouter();
  const { session } = useAuth();
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [error, setError] = useState("");

  const allowed = ["R001", "R002", "R003", "R004"];

  useEffect(() => {
    if (session && !allowed.includes(session.roleCode)) {
      router.replace("/dashboard");
    }
  }, [session, router]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const res = await fetch(`/api/v1/reports/summary?${params}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) throw new Error("Failed to load report data");
      const json = await res.json();
      setData(json.data);
    } catch {
      setError("Failed to load report data. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useRefreshOnPageShow(fetchData);

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
            <BarChart3 size={24} className="text-blue-600" />
            Reports &amp; Statistics
          </h1>
          <p className="mt-1 text-sm text-zinc-500">
            System-wide application statistics and trends.
          </p>
        </div>
        {/* Date filter */}
        <div className="flex items-center gap-2">
          <Input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="h-9 w-40 text-sm"
            placeholder="From"
          />
          <span className="text-sm text-zinc-400">—</span>
          <Input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="h-9 w-40 text-sm"
            placeholder="To"
          />
          <Button size="sm" onClick={fetchData} disabled={loading}>
            {loading ? "Loading…" : "Apply"}
          </Button>
          {(from || to) && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => { setFrom(""); setTo(""); }}
            >
              Clear
            </Button>
          )}
        </div>
      </div>

      {error && (
        <p className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400">
          {error}
        </p>
      )}

      {loading && (
        <div className="flex h-64 items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
        </div>
      )}

      {!loading && data && (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
            <StatCard icon={FileText} label="Total Applications" value={data.summary.total} color="bg-blue-600" />
            <StatCard icon={CheckCircle2} label="Approved" value={data.summary.approved} color="bg-green-600" />
            <StatCard icon={XCircle} label="Rejected" value={data.summary.rejected} color="bg-red-600" />
            <StatCard icon={Clock} label="Pending" value={data.summary.pending} color="bg-amber-500" />
            <StatCard icon={TrendingUp} label="In Progress" value={data.summary.inProgress} color="bg-violet-600" />
            <StatCard icon={BarChart3} label="This Month" value={data.summary.thisMonth} color="bg-sky-600" />
            <StatCard icon={BarChart3} label="This Year" value={data.summary.thisYear} color="bg-teal-600" />
          </div>

          {/* Charts row 1: Monthly trend + Status distribution */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Monthly trend line chart */}
            <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
              <h2 className="mb-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                Applications per Month
              </h2>
              {data.monthlySeries.length === 0 ? (
                <p className="py-8 text-center text-sm text-zinc-400">No data in selected range</p>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <LineChart data={data.monthlySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="count"
                      stroke="#2563eb"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                      name="Applications"
                    />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Status distribution bar chart */}
            <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
              <h2 className="mb-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                Status Distribution
              </h2>
              {data.byStatus.length === 0 ? (
                <p className="py-8 text-center text-sm text-zinc-400">No data</p>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={data.byStatus} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10 }} />
                    <YAxis
                      type="category"
                      dataKey="status"
                      tick={{ fontSize: 9 }}
                      width={140}
                      tickFormatter={(s) => s.replace(/_/g, " ")}
                    />
                    <Tooltip formatter={(v) => [v, "Count"]} labelFormatter={(l) => l.replace(/_/g, " ")} />
                    <Bar dataKey="count" name="Count" radius={[0, 3, 3, 0]}>
                      {data.byStatus.map((_, i) => (
                        <Cell key={i} fill={STATUS_COLORS[i % STATUS_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Charts row 2: Import/Export pie + Top HS chapters */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Import/Export donut */}
            <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
              <h2 className="mb-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                Deployment Scope
              </h2>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={data.byImportExport.filter((d) => d.count > 0)}
                    dataKey="count"
                    nameKey="type"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={3}
                    label={({ name, percent }) =>
                      `${name ?? ""} ${((percent ?? 0) * 100).toFixed(0)}%`
                    }
                  >
                    {data.byImportExport.map((_, i) => (
                      <Cell key={i} fill={IMPORT_EXPORT_COLORS[i % IMPORT_EXPORT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Top ISO/IEC chapters */}
            <div className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-700 dark:bg-zinc-800">
              <h2 className="mb-4 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                Top ISO/IEC Chapters
              </h2>
              {data.topHsChapters.length === 0 ? (
                <p className="py-8 text-center text-sm text-zinc-400">No HS code data</p>
              ) : (
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={data.topHsChapters}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="chapter" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Applications" fill="#7c3aed" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Status table */}
          <div className="rounded-lg border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-800">
            <div className="border-b border-zinc-200 px-4 py-3 dark:border-zinc-700">
              <h2 className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                Full Status Breakdown
              </h2>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-100 text-left dark:border-zinc-700">
                  <th className="px-4 py-2 text-xs font-semibold uppercase text-zinc-500">Status</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold uppercase text-zinc-500">Count</th>
                  <th className="px-4 py-2 text-right text-xs font-semibold uppercase text-zinc-500">% of Total</th>
                </tr>
              </thead>
              <tbody>
                {data.byStatus.map((row) => (
                  <tr
                    key={row.status}
                    className="border-b border-zinc-50 last:border-0 dark:border-zinc-800"
                  >
                    <td className="px-4 py-2 font-mono text-xs">{row.status.replace(/_/g, " ")}</td>
                    <td className="px-4 py-2 text-right font-semibold">{row.count}</td>
                    <td className="px-4 py-2 text-right text-zinc-500">
                      {data.summary.total > 0
                        ? `${((row.count / data.summary.total) * 100).toFixed(1)}%`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
