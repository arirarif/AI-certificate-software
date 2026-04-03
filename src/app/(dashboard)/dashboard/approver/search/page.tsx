"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { useRefreshOnPageShow } from "@/hooks/useRefreshOnPageShow";
import { StatusBadge } from "@/components/application/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { Search, ChevronLeft, ChevronRight } from "lucide-react";

interface AppItem {
  id: string;
  referenceNo?: string | null;
  status: string;
  productName?: string | null;
  companyName?: string | null;
  contactPersonName?: string | null;
  importExport?: string | null;
  submittedOn?: string | null;
  createdOn: string;
}

const STATUS_OPTIONS = [
  { label: "All Statuses", value: "" },
  { label: "Submitted", value: "SUBMITTED" },
  { label: "Accepted", value: "ACCEPTED" },
  { label: "Doc Required", value: "DOCUMENT_REQUIRED" },
  { label: "For Approval", value: "FOR_APPROVAL" },
  { label: "Hearing", value: "HEARING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
];

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("access_token") ?? "" : "";
}

export default function ApproverSearchPage() {
  const router = useRouter();
  const { session } = useAuth();
  const [items, setItems] = useState<AppItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [searched, setSearched] = useState(false);
  const limit = 15;

  useEffect(() => {
    if (session && !["R001", "R002", "R004"].includes(session.roleCode)) {
      router.replace("/dashboard");
    }
  }, [session, router]);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setSearched(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search) params.set("search", search);
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/v1/applications?${params}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        const { data } = await res.json();
        setItems(data.applications ?? []);
        setTotal(data.pagination?.total ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    if (search || statusFilter) fetchItems();
  }, [fetchItems, search, statusFilter]);

  useEffect(() => { setPage(1); }, [search, statusFilter]);
  useRefreshOnPageShow(fetchItems);

  function handleSearch() {
    setSearch(searchInput.trim());
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));
  if (session && !["R001", "R002", "R004"].includes(session.roleCode)) return null;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Advanced Search</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Search across all applications by reference number, company, or system name
        </p>
      </div>

      {/* Search controls */}
      <div className="rounded-lg border bg-card p-5 mb-6 space-y-4">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Reference no., company name, or system name..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
            />
          </div>
          <select
            className="border rounded-md px-3 py-2 text-sm bg-background"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <Button onClick={handleSearch}>Search</Button>
          {(search || statusFilter) && (
            <Button variant="outline" onClick={() => {
              setSearch(""); setSearchInput(""); setStatusFilter(""); setItems([]); setSearched(false);
            }}>
              Clear
            </Button>
          )}
        </div>
      </div>

      {/* Results */}
      {!searched ? (
        <div className="py-16 text-center text-muted-foreground text-sm">
          Enter a search term or select a status to find applications.
        </div>
      ) : (
        <>
          <div className="rounded-lg border bg-card overflow-hidden">
            {loading ? (
              <div className="p-10 text-center text-muted-foreground text-sm">Searching…</div>
            ) : items.length === 0 ? (
              <div className="p-10 text-center text-muted-foreground text-sm">No results found.</div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Reference</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">System / Model</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Company</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Type</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Status</th>
                    <th className="text-left px-4 py-3 font-medium text-muted-foreground">Submitted</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {items.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-muted/30 cursor-pointer transition-colors"
                      onClick={() => router.push(`/dashboard/approver/applications/${item.id}`)}
                    >
                      <td className="px-4 py-3 font-mono text-xs">{item.referenceNo ?? "—"}</td>
                      <td className="px-4 py-3 max-w-[180px] truncate">{item.productName ?? "—"}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {item.companyName ?? item.contactPersonName ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-xs capitalize">{item.importExport?.toLowerCase() ?? "—"}</td>
                      <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {item.submittedOn ? format(new Date(item.submittedOn), "dd MMM yyyy") : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <Button size="sm" variant="ghost"
                          onClick={(e) => { e.stopPropagation(); router.push(`/dashboard/approver/applications/${item.id}`); }}>
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-muted-foreground">
                {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                  <ChevronLeft size={14} />
                </Button>
                <span className="text-sm px-2 flex items-center">{page} / {totalPages}</span>
                <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                  <ChevronRight size={14} />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
