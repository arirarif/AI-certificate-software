"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useRefreshOnPageShow } from "@/hooks/useRefreshOnPageShow";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Search, ChevronLeft, ChevronRight, FileText } from "lucide-react";

interface Ruling {
  id: string;
  rulingNo: string;
  hsCode?: string | null;
  decisionText?: string | null;
  decisionDate?: string | null;
  issuedBy?: string | null;
  application?: {
    id: string;
    referenceNo?: string | null;
    productName?: string | null;
    importExport?: string | null;
  } | null;
}

export default function RulingsPage() {
  const router = useRouter();
  const [rulings, setRulings] = useState<Ruling[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [hsCode, setHsCode] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 15;

  const fetchRulings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search) params.set("q", search);
      if (hsCode) params.set("hsCode", hsCode);
      const res = await fetch(`/api/v1/rulings?${params}`);
      if (res.ok) {
        const { data } = await res.json();
        setRulings(data.rulings ?? []);
        setTotal(data.pagination?.total ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, hsCode]);

  useEffect(() => { fetchRulings(); }, [fetchRulings]);
  useEffect(() => { setPage(1); }, [search, hsCode]);
  useRefreshOnPageShow(fetchRulings);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">My Certificates</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Browse issued AI safety certifications and rulings
        </p>
      </div>

      {/* Search filters */}
      <div className="flex gap-3 mb-5">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search by ruling number, reference or decision text..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") setSearch(searchInput.trim()); }}
          />
        </div>
        <Input
          className="w-40"
          placeholder="HS Code"
          value={hsCode}
          onChange={(e) => setHsCode(e.target.value)}
        />
        <Button onClick={() => setSearch(searchInput.trim())}>Search</Button>
        {(search || hsCode) && (
          <Button variant="outline" onClick={() => { setSearch(""); setSearchInput(""); setHsCode(""); }}>
            Clear
          </Button>
        )}
      </div>

      {/* List */}
      <div className="space-y-3">
        {loading ? (
          <div className="py-16 text-center text-muted-foreground text-sm">Loading…</div>
        ) : rulings.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground text-sm">
            No certificates found.
          </div>
        ) : (
          rulings.map((r) => (
            <div
              key={r.id}
              className="rounded-lg border bg-card p-4 flex items-start gap-4 hover:bg-muted/30 cursor-pointer transition-colors"
              onClick={() => r.application && router.push(`/dashboard/applications/${r.application.id}`)}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-green-100 text-green-700">
                <FileText size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-1">
                  <span className="font-semibold text-sm">{r.rulingNo}</span>
                  {r.hsCode && (
                    <span className="text-xs bg-muted px-2 py-0.5 rounded font-mono">{r.hsCode}</span>
                  )}
                  <span className="text-xs text-muted-foreground ml-auto">
                    {r.decisionDate ? format(new Date(r.decisionDate), "dd MMM yyyy") : "—"}
                  </span>
                </div>
                {r.application?.productName && (
                  <p className="text-sm font-medium truncate">{r.application.productName}</p>
                )}
                {r.decisionText && (
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{r.decisionText}</p>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  Ref: {r.application?.referenceNo ?? "—"} &nbsp;·&nbsp;
                  Issued by: {r.issuedBy ?? "Authority"}
                </p>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-5">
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
    </div>
  );
}
