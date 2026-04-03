"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { useRefreshOnPageShow } from "@/hooks/useRefreshOnPageShow";
import { StatusBadge } from "@/components/application/StatusBadge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { PlusCircle, ChevronLeft, ChevronRight } from "lucide-react";

interface Application {
  id: string;
  referenceNo?: string | null;
  productName?: string | null;
  contactPersonName?: string | null;
  companyName?: string | null;
  status: string;
  submittedOn?: string | null;
  createdOn: string;
}

const ALL_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "ACCEPTED",
  "DOCUMENT_REQUIRED",
  "FOR_APPROVAL",
  "APPROVED",
  "REJECTED",
  "WITHDRAWN",
];

const TABS = [
  { label: "All", value: "" },
  { label: "Draft", value: "DRAFT" },
  { label: "Submitted", value: "SUBMITTED" },
  { label: "In Progress", value: "FOR_APPROVAL" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
  { label: "Withdrawn", value: "WITHDRAWN" },
];

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("access_token") ?? "" : "";
}

export default function ApplicationsPage() {
  const router = useRouter();
  const { session } = useAuth();
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  const isApplicant = session?.roleCode === "R005";

  const fetchApps = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/v1/applications?${params}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        const { data } = await res.json();
        setApps(data.applications ?? []);
        setTotal(data.pagination?.total ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchApps();
  }, [fetchApps]);

  useRefreshOnPageShow(fetchApps);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold">
            {isApplicant ? "My Submissions" : "Submissions"}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            {isApplicant
              ? "Track and manage your AI safety certification submissions"
              : "Review and process submitter certification requests"}
          </p>
        </div>
        {isApplicant && (
          <Button onClick={() => router.push("/dashboard/applications/new")}>
            <PlusCircle className="size-4 mr-2" />
            New Submission
          </Button>
        )}
      </div>

      {/* Status tabs */}
      <div className="flex gap-1 mb-4 overflow-x-auto pb-1">
        {TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => { setStatusFilter(tab.value); setPage(1); }}
            className={[
              "px-3 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap transition-colors",
              statusFilter === tab.value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground hover:bg-accent",
            ].join(" ")}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="rounded-lg border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Ref No.</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">System / Model</th>
              {!isApplicant && (
                <th className="text-left px-4 py-3 font-medium text-muted-foreground">Applicant</th>
              )}
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
              <th className="text-left px-4 py-3 font-medium text-muted-foreground">Date</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {loading ? (
              <tr>
                <td
                  colSpan={isApplicant ? 5 : 6}
                  className="text-center py-10 text-muted-foreground"
                >
                  Loading…
                </td>
              </tr>
            ) : apps.length === 0 ? (
              <tr>
                <td
                  colSpan={isApplicant ? 5 : 6}
                  className="text-center py-10 text-muted-foreground"
                >
                  No applications found.
                  {isApplicant && (
                    <button
                      onClick={() => router.push("/dashboard/applications/new")}
                      className="ml-2 text-primary underline underline-offset-2"
                    >
                      Submit your first
                    </button>
                  )}
                </td>
              </tr>
            ) : (
              apps.map((app) => (
                <tr
                  key={app.id}
                  className="hover:bg-muted/30 cursor-pointer transition-colors"
                  onClick={() => router.push(`/dashboard/applications/${app.id}`)}
                >
                  <td className="px-4 py-3 font-mono text-xs">
                    {app.referenceNo ?? <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="px-4 py-3 max-w-64 truncate">
                    {app.productName ?? <span className="text-muted-foreground">Untitled draft</span>}
                  </td>
                  {!isApplicant && (
                    <td className="px-4 py-3 text-muted-foreground">
                      {app.companyName ?? app.contactPersonName ?? "—"}
                    </td>
                  )}
                  <td className="px-4 py-3">
                    <StatusBadge status={app.status} size="sm" />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {app.submittedOn
                      ? format(new Date(app.submittedOn), "dd MMM yyyy")
                      : format(new Date(app.createdOn), "dd MMM yyyy")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      className="text-xs text-primary hover:underline"
                      onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/applications/${app.id}`); }}
                    >
                      View →
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 text-sm text-muted-foreground">
          <span>
            Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
          </span>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page === totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
