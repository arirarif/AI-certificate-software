"use client";

import { useEffect, useState, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, FileText, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Ruling {
  id: string;
  rulingNo: string;
  hsCode: string | null;
  decisionText: string | null;
  conditions: string | null;
  decisionDate: string | null;
  createdOn: string;
  application: {
    id: string;
    referenceNo: string | null;
    contactPersonName: string | null;
    productName: string | null;
    importExport: string | null;
    approvedOn: string | null;
  };
}

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export default function PublicRulingsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-40 text-sm text-muted-foreground">Loading…</div>}>
      <RulingsContent />
    </Suspense>
  );
}

function RulingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [rulings, setRulings] = useState<Ruling[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [hsCode, setHsCode] = useState(searchParams.get("hsCode") ?? "");
  const page = parseInt(searchParams.get("page") ?? "1");

  const fetchRulings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", "20");
      if (query) params.set("q", query);
      if (hsCode) params.set("hsCode", hsCode);

      const res = await fetch(`/api/v1/rulings?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setRulings(json.data.rulings);
        setPagination(json.data.pagination);
      }
    } finally {
      setLoading(false);
    }
  }, [page, query, hsCode]);

  useEffect(() => {
    fetchRulings();
  }, [fetchRulings]);

  function navigate(newPage: number) {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (hsCode) params.set("hsCode", hsCode);
    params.set("page", String(newPage));
    router.push(`/rulings?${params.toString()}`);
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (hsCode) params.set("hsCode", hsCode);
    params.set("page", "1");
    router.push(`/rulings?${params.toString()}`);
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950">
      {/* Header */}
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto max-w-5xl px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
              Public Certificate Registry
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              NEXUS · National AI Safety Certification Authority
            </p>
          </div>
          <a
            href="/sign-in"
            className="text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            Sign in →
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {/* Search bar */}
        <form onSubmit={handleSearch} className="mb-8 flex gap-3">
          <div className="relative flex-1">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search certificate ID, AI system name, or reference..."
              className="w-full rounded-lg border border-zinc-200 bg-white py-2.5 pl-9 pr-4 text-sm focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
            />
          </div>
          <input
            type="text"
            value={hsCode}
            onChange={(e) => setHsCode(e.target.value)}
            placeholder="ISO Code"
            className="w-36 rounded-lg border border-zinc-200 bg-white px-3 py-2.5 text-sm focus:border-zinc-400 focus:outline-none focus:ring-2 focus:ring-zinc-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
          />
          <Button type="submit" variant="default">
            Search
          </Button>
        </form>

        {/* Results count */}
        {pagination && (
          <p className="mb-4 text-sm text-zinc-500 dark:text-zinc-400">
            {pagination.total === 0
              ? "No certificates found"
              : `Showing ${(page - 1) * pagination.limit + 1}–${Math.min(page * pagination.limit, pagination.total)} of ${pagination.total} certificate${pagination.total !== 1 ? "s" : ""}`}
          </p>
        )}

        {/* Rulings list */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-800" />
            ))}
          </div>
        ) : rulings.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 py-20 dark:border-zinc-700">
            <FileText size={40} className="mb-3 text-zinc-300 dark:text-zinc-600" />
            <p className="text-sm font-medium text-zinc-500">No certificates found</p>
            <p className="mt-1 text-xs text-zinc-400">Try adjusting your search terms</p>
          </div>
        ) : (
          <div className="space-y-3">
            {rulings.map((ruling) => (
              <div
                key={ruling.id}
                className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                        {ruling.rulingNo}
                      </span>
                      {ruling.hsCode && (
                        <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 dark:bg-blue-900/20 dark:text-blue-400">
                          ISO: {ruling.hsCode}
                        </span>
                      )}
                      {ruling.application.importExport && (
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
                          {ruling.application.importExport}
                        </span>
                      )}
                    </div>
                    {ruling.application.productName && (
                      <p className="text-sm text-zinc-700 dark:text-zinc-300 mb-1">
                        {ruling.application.productName}
                      </p>
                    )}
                    {ruling.decisionText && (
                      <p className="text-sm text-zinc-500 dark:text-zinc-400 line-clamp-2">
                        {ruling.decisionText}
                      </p>
                    )}
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-xs text-zinc-400">
                      {ruling.decisionDate
                        ? new Date(ruling.decisionDate).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })
                        : "—"}
                    </p>
                    {ruling.application.referenceNo && (
                      <p className="mt-0.5 text-xs text-zinc-400">
                        Ref: {ruling.application.referenceNo}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => navigate(page - 1)}
            >
              <ChevronLeft size={16} />
              Previous
            </Button>
            <span className="text-sm text-zinc-500">
              Page {page} of {pagination.totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pagination.totalPages}
              onClick={() => navigate(page + 1)}
            >
              Next
              <ChevronRight size={16} />
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
