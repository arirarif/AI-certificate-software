"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { useRouter } from "next/navigation";
import { useRefreshOnPageShow } from "@/hooks/useRefreshOnPageShow";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format } from "date-fns";
import { Search, RefreshCw, UserCog, Power, Eye } from "lucide-react";
import { StatusBadge } from "@/components/application/StatusBadge";

interface Applicant {
  id: string;
  userId: string;
  status: string;
  createdOn: string;
  registration: {
    name: string;
    email: string;
    mobileNumber?: string | null;
    applicantType?: string | null;
    bin?: string | null;
    identNo?: string | null;
    status: string;
  } | null;
}

interface ApplicantDetail extends Applicant {
  applications: {
    id: string;
    referenceNo?: string | null;
    status: string;
    productName?: string | null;
    submittedOn?: string | null;
    createdOn: string;
    importExport?: string | null;
  }[];
}

const STATUS_OPTIONS = [
  { label: "All Status", value: "" },
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
];

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("access_token") ?? "" : "";
}

function authHeaders() {
  return { Authorization: `Bearer ${getToken()}`, "Content-Type": "application/json" };
}

// ── Detail Modal ─────────────────────────────────────────────────────────────

function ApplicantDetailModal({
  applicantId,
  open,
  onClose,
  onStatusChanged,
  currentUserId,
}: {
  applicantId: string | null;
  open: boolean;
  onClose: () => void;
  onStatusChanged: () => void;
  currentUserId?: string;
}) {
  const [data, setData] = useState<ApplicantDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusLoading, setStatusLoading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!applicantId || !open) return;
    setLoading(true);
    setData(null);
    fetch(`/api/v1/admin/applicants/${applicantId}`, { headers: authHeaders() })
      .then((r) => r.json())
      .then((j) => setData(j.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [applicantId, open]);

  async function handleToggleStatus() {
    if (!data) return;
    const newStatus = data.status === "active" ? "inactive" : "active";
    setStatusLoading(true);
    try {
      const res = await fetch(`/api/v1/admin/applicants/${data.id}/status`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setData((prev) => prev ? { ...prev, status: newStatus } : prev);
        onStatusChanged();
      }
    } finally {
      setStatusLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen: boolean) => !isOpen && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Submitter Details</DialogTitle>
        </DialogHeader>
        {loading ? (
          <div className="py-10 text-center text-muted-foreground">
            <RefreshCw size={18} className="animate-spin inline mr-2" />Loading…
          </div>
        ) : data ? (
          <div className="space-y-4 mt-2">
            {/* Profile */}
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-xs text-muted-foreground block">User ID</span>
                <span className="font-mono font-semibold">{data.userId}</span>
              </div>
              <div>
                <span className="text-xs text-muted-foreground block">Status</span>
                <div className="flex items-center gap-2">
                  <Badge variant={data.status === "active" ? "default" : "secondary"}>{data.status}</Badge>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-6 text-xs px-2"
                    onClick={handleToggleStatus}
                    disabled={statusLoading}
                  >
                    {statusLoading ? <RefreshCw size={11} className="animate-spin" /> : <Power size={11} className="mr-1" />}
                    {data.status === "active" ? "Deactivate" : "Activate"}
                  </Button>
                </div>
              </div>
              <div>
                <span className="text-xs text-muted-foreground block">Name</span>
                <span>{data.registration?.name ?? "—"}</span>
              </div>
              <div>
                <span className="text-xs text-muted-foreground block">Email</span>
                <span>{data.registration?.email ?? "—"}</span>
              </div>
              <div>
                <span className="text-xs text-muted-foreground block">Mobile</span>
                <span>{data.registration?.mobileNumber ?? "—"}</span>
              </div>
              <div>
                <span className="text-xs text-muted-foreground block">Submitter Type</span>
                <span>{data.registration?.applicantType ?? "—"}</span>
              </div>
              <div>
                <span className="text-xs text-muted-foreground block">BIN</span>
                <span>{data.registration?.bin ?? "—"}</span>
              </div>
              <div>
                <span className="text-xs text-muted-foreground block">Ident No</span>
                <span>{data.registration?.identNo ?? "—"}</span>
              </div>
            </div>

            {/* Applications */}
            <div>
              <h3 className="text-sm font-semibold mb-2">Applications ({data.applications.length})</h3>
              {data.applications.length === 0 ? (
                <p className="text-sm text-muted-foreground">No applications yet</p>
              ) : (
                <div className="rounded-lg border border-border overflow-hidden">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-zinc-50 dark:bg-zinc-800 border-b border-border">
                        <th className="px-3 py-2 text-left text-xs text-muted-foreground font-medium">Ref No</th>
                        <th className="px-3 py-2 text-left text-xs text-muted-foreground font-medium">System / Model</th>
                        <th className="px-3 py-2 text-left text-xs text-muted-foreground font-medium">Status</th>
                        <th className="px-3 py-2 text-left text-xs text-muted-foreground font-medium">Date</th>
                        <th className="px-3 py-2" />
                      </tr>
                    </thead>
                    <tbody>
                      {data.applications.map((app) => (
                        <tr key={app.id} className="border-b border-border last:border-0">
                          <td className="px-3 py-2 font-mono text-xs">{app.referenceNo ?? "Draft"}</td>
                          <td className="px-3 py-2 text-muted-foreground">{app.productName ?? "—"}</td>
                          <td className="px-3 py-2"><StatusBadge status={app.status} /></td>
                          <td className="px-3 py-2 text-muted-foreground text-xs">
                            {app.submittedOn ? format(new Date(app.submittedOn), "dd MMM yyyy") : format(new Date(app.createdOn), "dd MMM yyyy")}
                          </td>
                          <td className="px-3 py-2">
                            <Button variant="ghost" size="sm" className="h-6 px-2" onClick={() => { onClose(); router.push(`/dashboard/applications/${app.id}`); }}>
                              <Eye size={12} />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground py-4">Unable to load applicant details.</p>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────

export default function AdminApplicantsPage() {
  const router = useRouter();
  const { session } = useAuth();
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 15;

  const [detailId, setDetailId] = useState<string | null>(null);

  useEffect(() => {
    if (session && !["R001", "R002"].includes(session.roleCode)) {
      router.replace("/dashboard");
    }
  }, [session, router]);

  const fetchApplicants = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search) params.set("q", search);
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/v1/admin/applicants?${params}`, { headers: authHeaders() });
      if (res.ok) {
        const { data } = await res.json();
        setApplicants(data.applicants ?? []);
        setTotal(data.pagination?.total ?? 0);
        setTotalPages(data.pagination?.totalPages ?? 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => { fetchApplicants(); }, [fetchApplicants]);
  useRefreshOnPageShow(fetchApplicants);
  useEffect(() => { setPage(1); }, [search, statusFilter]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Submitters</h1>
          <p className="text-sm text-muted-foreground mt-0.5">View and manage registered applicants</p>
        </div>
        <span className="text-sm text-muted-foreground">{total} applicant{total !== 1 ? "s" : ""}</span>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && setSearch(searchInput.trim())}
            placeholder="Search by name, user ID, email or BIN…"
            className="pl-8"
          />
        </div>
        <Button variant="outline" size="sm" onClick={() => setSearch(searchInput.trim())}><Search size={14} /></Button>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          {STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <Button variant="ghost" size="sm" onClick={fetchApplicants} disabled={loading}>
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-white dark:bg-zinc-900 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-zinc-50 dark:bg-zinc-800">
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">User ID</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Name</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Email</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Type</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">BIN</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Registered</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-muted-foreground">
                  <RefreshCw size={18} className="animate-spin inline mr-2" />Loading…
                </td>
              </tr>
            ) : applicants.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-muted-foreground">
                  <UserCog size={32} className="mx-auto mb-2 opacity-30" />No applicants found
                </td>
              </tr>
            ) : (
              applicants.map((a) => (
                <tr key={a.id} className="border-b border-border last:border-0 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs font-semibold">{a.userId}</td>
                  <td className="px-4 py-3">{a.registration?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{a.registration?.email ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{a.registration?.applicantType ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{a.registration?.bin ?? "—"}</td>
                  <td className="px-4 py-3">
                    <Badge variant={a.status === "active" ? "default" : "secondary"}>{a.status}</Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{format(new Date(a.createdOn), "dd MMM yyyy")}</td>
                  <td className="px-4 py-3">
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => setDetailId(a.id)} title="View details">
                      <Eye size={13} />
                    </Button>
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
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-1.5">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </div>
      )}

      <ApplicantDetailModal
        applicantId={detailId}
        open={!!detailId}
        onClose={() => setDetailId(null)}
        onStatusChanged={fetchApplicants}
        currentUserId={session?.userId}
      />
    </div>
  );
}
