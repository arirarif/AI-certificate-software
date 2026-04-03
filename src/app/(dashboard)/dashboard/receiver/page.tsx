"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { useRefreshOnPageShow } from "@/hooks/useRefreshOnPageShow";
import { StatusBadge } from "@/components/application/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { format } from "date-fns";
import { Search, ChevronLeft, ChevronRight, Inbox, FolderOpen } from "lucide-react";

interface QueueItem {
  id: string;
  referenceNo?: string | null;
  status: string;
  productName?: string | null;
  contactPersonName?: string | null;
  applicantType?: string | null;
  importExport?: string | null;
  submittedOn?: string | null;
  createdOn: string;
}

const QUEUE_TABS = [
  { label: "New Submissions", value: "new", icon: Inbox },
  { label: "Received Applications", value: "received", icon: FolderOpen },
  { label: "All", value: "all", icon: null },
];

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("access_token") ?? "" : "";
}

export default function ReceiverQueuePage() {
  const router = useRouter();
  const { session } = useAuth();
  const [items, setItems] = useState<QueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [queue, setQueue] = useState("new");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 10;

  const isReceiver = session?.roleCode === "R003";
  const isStaff = ["R001", "R002", "R003"].includes(session?.roleCode ?? "");

  useEffect(() => {
    if (session && !isStaff) {
      router.replace("/dashboard");
    }
  }, [session, isStaff, router]);

  const fetchQueue = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        queue,
        page: String(page),
        limit: String(limit),
      });
      if (search) params.set("search", search);
      const res = await fetch(`/api/v1/receiver/queue?${params}`, {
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
  }, [queue, page, search]);

  useEffect(() => {
    fetchQueue();
  }, [fetchQueue]);

  useRefreshOnPageShow(fetchQueue);

  // Reset to page 1 when tab or search changes
  useEffect(() => { setPage(1); }, [queue, search]);

  const totalPages = Math.ceil(total / limit);

  function handleSearch() {
    setSearch(searchInput.trim());
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") handleSearch();
  }

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Application Queue</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {isReceiver ? "Manage incoming and received applications" : "View all application queues"}
          </p>
        </div>
        <span className="text-sm text-muted-foreground">{total} application{total !== 1 ? "s" : ""}</span>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border">
        {QUEUE_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setQueue(tab.value)}
            className={`flex items-center gap-1.5 px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px ${
              queue === tab.value
                ? "border-primary text-primary"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.icon && <tab.icon size={14} />}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="flex gap-2 max-w-md">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by reference no, product, or applicant..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className="pl-9"
          />
        </div>
        <Button variant="outline" onClick={handleSearch}>Search</Button>
        {search && (
          <Button variant="ghost" onClick={() => { setSearch(""); setSearchInput(""); }}>
            Clear
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="rounded-md border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Ref No</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">System / Model</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Submitter</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Type</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Status</th>
              <th className="text-left px-4 py-2.5 font-medium text-muted-foreground">Submitted</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-muted-foreground">
                  Loading...
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="text-center py-12 text-muted-foreground">
                  {search ? `No results for "${search}"` : "No applications in this queue"}
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr
                  key={item.id}
                  onClick={() => router.push(`/dashboard/receiver/applications/${item.id}`)}
                  className="border-t border-border hover:bg-muted/30 cursor-pointer transition-colors"
                >
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {item.referenceNo ?? "—"}
                  </td>
                  <td className="px-4 py-3 max-w-xs truncate">{item.productName ?? "—"}</td>
                  <td className="px-4 py-3">{item.contactPersonName ?? "—"}</td>
                  <td className="px-4 py-3 capitalize">{item.importExport ?? "—"}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">
                    {item.submittedOn
                      ? format(new Date(item.submittedOn), "dd MMM yyyy")
                      : format(new Date(item.createdOn), "dd MMM yyyy")}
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
          <span>
            Showing {(page - 1) * limit + 1}–{Math.min(page * limit, total)} of {total}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <ChevronLeft size={14} />
            </Button>
            <span className="px-2 py-1">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              <ChevronRight size={14} />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
