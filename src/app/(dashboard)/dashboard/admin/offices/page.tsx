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
  DialogFooter,
} from "@/components/ui/dialog";
import { format } from "date-fns";
import { Search, Plus, Building2, RefreshCw, Pencil, Trash2 } from "lucide-react";

interface Office {
  id: string;
  name: string;
  code?: string | null;
  type?: string | null;
  emailAddress?: string | null;
  parentId?: string | null;
  status: string;
  createdOn: string;
  parent?: { id: string; name: string } | null;
  _count?: { children: number };
}

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("access_token") ?? "" : "";
}

function authHeaders() {
  return { Authorization: `Bearer ${getToken()}`, "Content-Type": "application/json" };
}

const OFFICE_TYPES = ["", "Review Authority", "Regional Office", "National Office", "Division", "Branch", "Other"];

// ── Office Form Modal ────────────────────────────────────────────────────────

function OfficeFormModal({
  office,
  allOffices,
  open,
  onClose,
  onSaved,
}: {
  office: Office | null;
  allOffices: Office[];
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const isEdit = !!office;
  const [form, setForm] = useState({ name: "", code: "", type: "", emailAddress: "", parentId: "" });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (open) {
      setForm({
        name: office?.name ?? "",
        code: office?.code ?? "",
        type: office?.type ?? "",
        emailAddress: office?.emailAddress ?? "",
        parentId: office?.parentId ?? "",
      });
      setErr("");
    }
  }, [open, office]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const body = {
        name: form.name,
        code: form.code || undefined,
        type: form.type || undefined,
        emailAddress: form.emailAddress || undefined,
        parentId: form.parentId || null,
      };
      const url = isEdit ? `/api/v1/admin/offices/${office!.id}` : "/api/v1/admin/offices";
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(body) });
      const json = await res.json();
      if (!res.ok) { setErr(json.message ?? "Error saving office"); return; }
      onSaved();
      onClose();
    } catch {
      setErr("Network error");
    } finally {
      setLoading(false);
    }
  }

  // When editing, exclude self from parent options
  const parentOptions = allOffices.filter((o) => o.id !== office?.id && o.status === "Active");

  return (
    <Dialog open={open} onOpenChange={(isOpen: boolean) => !isOpen && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Office" : "Create Office"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3 mt-2">
          <div>
            <label className="text-xs font-medium text-muted-foreground">Office Name *</label>
            <Input name="name" value={form.name} onChange={handleChange} placeholder="Full office name" required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Code</label>
              <Input name="code" value={form.code} onChange={handleChange} placeholder="e.g. CH-DHK" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Type</label>
              <select
                name="type"
                value={form.type}
                onChange={handleChange}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                {OFFICE_TYPES.map((t) => <option key={t} value={t}>{t || "Select type"}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Email Address</label>
            <Input name="emailAddress" type="email" value={form.emailAddress} onChange={handleChange} placeholder="office@nbr.gov.bd" />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Parent Office</label>
            <select
              name="parentId"
              value={form.parentId}
              onChange={handleChange}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">None (top level)</option>
              {parentOptions.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
          {err && <p className="text-sm text-destructive">{err}</p>}
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
            <Button type="submit" disabled={loading}>{loading ? "Saving…" : isEdit ? "Save Changes" : "Create Office"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Confirm Deactivate ────────────────────────────────────────────────────────

function ConfirmDeactivateModal({
  office,
  open,
  onClose,
  onDeactivated,
}: {
  office: Office | null;
  open: boolean;
  onClose: () => void;
  onDeactivated: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  async function handleConfirm() {
    if (!office) return;
    setLoading(true);
    setErr("");
    try {
      const res = await fetch(`/api/v1/admin/offices/${office.id}`, { method: "DELETE", headers: authHeaders() });
      const json = await res.json();
      if (!res.ok) { setErr(json.message ?? "Error deactivating office"); return; }
      onDeactivated();
      onClose();
    } catch {
      setErr("Network error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(isOpen: boolean) => !isOpen && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Deactivate Office</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground py-2">
          Are you sure you want to deactivate <strong>{office?.name}</strong>? This will not delete the office but mark it inactive.
        </p>
        {err && <p className="text-sm text-destructive">{err}</p>}
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
          <Button variant="destructive" onClick={handleConfirm} disabled={loading}>
            {loading ? "Deactivating…" : "Deactivate"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────

export default function AdminOfficesPage() {
  const router = useRouter();
  const { session } = useAuth();
  const [offices, setOffices] = useState<Office[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("Active");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 20;

  const [formOffice, setFormOffice] = useState<Office | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deactivateOffice, setDeactivateOffice] = useState<Office | null>(null);

  useEffect(() => {
    if (session && !["R001", "R002"].includes(session.roleCode)) router.replace("/dashboard");
  }, [session, router]);

  const fetchOffices = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search) params.set("q", search);
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/v1/admin/offices?${params}`, { headers: authHeaders() });
      if (res.ok) {
        const { data } = await res.json();
        setOffices(data.offices ?? []);
        setTotal(data.pagination?.total ?? 0);
        setTotalPages(data.pagination?.totalPages ?? 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => { fetchOffices(); }, [fetchOffices]);
  useRefreshOnPageShow(fetchOffices);
  useEffect(() => { setPage(1); }, [search, statusFilter]);

  function openCreate() { setFormOffice(null); setFormOpen(true); }
  function openEdit(o: Office) { setFormOffice(o); setFormOpen(true); }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Offices</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage customs offices and their hierarchy</p>
        </div>
        <Button onClick={openCreate} className="gap-1.5"><Plus size={16} /> New Office</Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && setSearch(searchInput.trim())}
            placeholder="Search by name or code…"
            className="pl-8"
          />
        </div>
        <Button variant="outline" size="sm" onClick={() => setSearch(searchInput.trim())}><Search size={14} /></Button>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">All Status</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
        <Button variant="ghost" size="sm" onClick={fetchOffices} disabled={loading}>
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
        </Button>
        <span className="text-sm text-muted-foreground ml-auto">{total} office{total !== 1 ? "s" : ""}</span>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-white dark:bg-zinc-900 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-zinc-50 dark:bg-zinc-800">
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Name</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Code</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Type</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Parent</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Children</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                <RefreshCw size={18} className="animate-spin inline mr-2" />Loading…
              </td></tr>
            ) : offices.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                <Building2 size={32} className="mx-auto mb-2 opacity-30" />No offices found
              </td></tr>
            ) : (
              offices.map((o) => (
                <tr key={o.id} className="border-b border-border last:border-0 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                  <td className="px-4 py-3 font-medium">{o.name}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{o.code ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{o.type ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{o.parent?.name ?? "Top Level"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{o._count?.children ?? 0}</td>
                  <td className="px-4 py-3">
                    <Badge variant={o.status === "Active" ? "default" : "secondary"}>{o.status}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => openEdit(o)} title="Edit">
                        <Pencil size={13} />
                      </Button>
                      {o.status === "Active" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                          onClick={() => setDeactivateOffice(o)}
                          title="Deactivate"
                        >
                          <Trash2 size={13} />
                        </Button>
                      )}
                    </div>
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

      <OfficeFormModal
        office={formOffice}
        allOffices={offices}
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={fetchOffices}
      />
      <ConfirmDeactivateModal
        office={deactivateOffice}
        open={!!deactivateOffice}
        onClose={() => setDeactivateOffice(null)}
        onDeactivated={fetchOffices}
      />
    </div>
  );
}
