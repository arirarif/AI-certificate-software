"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { useRouter } from "next/navigation";
import { useRefreshOnPageShow } from "@/hooks/useRefreshOnPageShow";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { Search, RefreshCw, Shield, ChevronLeft, ChevronRight } from "lucide-react";

interface ActivityLog {
  id: string;
  description: string;
  referenceId: string;
  referenceName: string;
  createdBy: string | null;
  createdOn: string;
}

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("access_token") ?? "" : "";
}
function authHeaders() {
  return { Authorization: `Bearer ${getToken()}` };
}

const REF_COLORS: Record<string, string> = {
  login: "bg-blue-100 text-blue-700",
  office: "bg-teal-100 text-teal-700",
  application: "bg-purple-100 text-purple-700",
  calendar_year: "bg-amber-100 text-amber-700",
  ruling: "bg-green-100 text-green-700",
};

export default function AdminActivityLogPage() {
  const router = useRouter();
  const { session } = useAuth();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [createdBy, setCreatedBy] = useState("");
  const [createdByInput, setCreatedByInput] = useState("");
  const [refFilter, setRefFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [refNames, setRefNames] = useState<string[]>([]);
  const limit = 30;

  useEffect(() => {
    if (session && !["R001", "R002"].includes(session.roleCode)) router.replace("/dashboard");
  }, [session, router]);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search) params.set("q", search);
      if (createdBy) params.set("createdBy", createdBy);
      if (refFilter) params.set("reference", refFilter);
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);
      const res = await fetch(`/api/v1/admin/activity-log?${params}`, { headers: authHeaders() });
      if (res.ok) {
        const { data } = await res.json();
        setLogs(data.logs ?? []);
        setTotal(data.pagination?.total ?? 0);
        setTotalPages(data.pagination?.totalPages ?? 1);
        if (data.referenceNames?.length) setRefNames(data.referenceNames);
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, createdBy, refFilter, fromDate, toDate]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);
  useRefreshOnPageShow(fetchLogs);
  useEffect(() => { setPage(1); }, [search, createdBy, refFilter, fromDate, toDate]);

  function applyFilters() {
    setSearch(searchInput.trim());
    setCreatedBy(createdByInput.trim());
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Activity Log</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Audit trail of all system actions</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Shield size={14} />
          {total} event{total !== 1 ? "s" : ""}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[200px]">
          <label className="text-xs text-muted-foreground block mb-1">Search description</label>
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && applyFilters()}
            placeholder="Search description…"
          />
        </div>
        <div className="w-36">
          <label className="text-xs text-muted-foreground block mb-1">User ID</label>
          <Input
            value={createdByInput}
            onChange={(e) => setCreatedByInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && applyFilters()}
            placeholder="e.g. admin1"
          />
        </div>
        <div className="w-36">
          <label className="text-xs text-muted-foreground block mb-1">Reference</label>
          <select
            value={refFilter}
            onChange={(e) => setRefFilter(e.target.value)}
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            <option value="">All types</option>
            {refNames.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </div>
        <div>
          <label className="text-xs text-muted-foreground block mb-1">From</label>
          <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-36" />
        </div>
        <div>
          <label className="text-xs text-muted-foreground block mb-1">To</label>
          <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-36" />
        </div>
        <Button variant="outline" size="sm" className="mb-0.5" onClick={applyFilters}><Search size={14} /></Button>
        <Button variant="ghost" size="sm" className="mb-0.5" onClick={fetchLogs} disabled={loading}>
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-white dark:bg-zinc-900 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-zinc-50 dark:bg-zinc-800">
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Timestamp</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">User</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Description</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Reference</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">
                  <RefreshCw size={18} className="animate-spin inline mr-2" />Loading…
                </td>
              </tr>
            ) : logs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">
                  <Shield size={32} className="mx-auto mb-2 opacity-30" />No activity logs found
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id} className="border-b border-border last:border-0 hover:bg-zinc-50 dark:hover:bg-zinc-800/30 transition-colors">
                  <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">
                    {format(new Date(log.createdOn), "dd MMM yyyy HH:mm:ss")}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-medium">{log.createdBy ?? "system"}</td>
                  <td className="px-4 py-3">{log.description}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${REF_COLORS[log.referenceName] ?? "bg-gray-100 text-gray-700"}`}>
                      {log.referenceName}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Page {page} of {totalPages} · {total} total</span>
          <div className="flex gap-1.5">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft size={14} />Previous
            </Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              Next<ChevronRight size={14} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
