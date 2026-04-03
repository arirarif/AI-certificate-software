"use client";

import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/providers/AuthProvider";
import { useRouter } from "next/navigation";
import { useRefreshOnPageShow } from "@/hooks/useRefreshOnPageShow";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { Search, Plus, UserCog, RefreshCw, Pencil, Power } from "lucide-react";

interface UserRecord {
  id: string;
  userId: string;
  status: string;
  createdOn: string;
  role: { code: string; name: string };
  registration: {
    id: string;
    name: string;
    email: string;
    mobileNumber?: string | null;
    designation?: string | null;
    office?: { id: string; name: string } | null;
  } | null;
}

interface Office {
  id: string;
  name: string;
  code?: string | null;
}

const ROLE_OPTIONS = [
  { label: "All Roles", value: "" },
  { label: "Super Admin (R001)", value: "R001" },
  { label: "Admin (R002)", value: "R002" },
  { label: "Receiver (R003)", value: "R003" },
  { label: "Approver (R004)", value: "R004" },
];

const STATUS_OPTIONS = [
  { label: "All Status", value: "" },
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
];

const ROLE_COLORS: Record<string, string> = {
  R001: "bg-purple-100 text-purple-700",
  R002: "bg-blue-100 text-blue-700",
  R003: "bg-teal-100 text-teal-700",
  R004: "bg-orange-100 text-orange-700",
};

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("access_token") ?? "" : "";
}

function authHeaders() {
  return { Authorization: `Bearer ${getToken()}`, "Content-Type": "application/json" };
}

// ── Create User Modal ────────────────────────────────────────────────────────

function CreateUserModal({
  open,
  onClose,
  onCreated,
  offices,
  canCreateAdmin,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  offices: Office[];
  canCreateAdmin: boolean;
}) {
  const [form, setForm] = useState({
    userId: "",
    password: "",
    roleCode: "R003",
    name: "",
    email: "",
    mobileNumber: "",
    designation: "",
    officeId: "",
  });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setLoading(true);
    try {
      const body: Record<string, string | undefined> = {
        userId: form.userId,
        password: form.password,
        roleCode: form.roleCode,
        name: form.name,
        email: form.email,
        mobileNumber: form.mobileNumber || undefined,
        designation: form.designation || undefined,
        officeId: form.officeId || undefined,
      };
      const res = await fetch("/api/v1/admin/users", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) { setErr(json.message ?? "Error creating user"); return; }
      onCreated();
      onClose();
    } catch {
      setErr("Network error");
    } finally {
      setLoading(false);
    }
  }

  const createRoles = canCreateAdmin
    ? ROLE_OPTIONS.filter((r) => r.value && r.value !== "R001")
    : ROLE_OPTIONS.filter((r) => ["R003", "R004"].includes(r.value));

  return (
    <Dialog open={open} onOpenChange={(isOpen: boolean) => !isOpen && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Staff User</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-3 mt-2">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">User ID *</label>
              <Input name="userId" value={form.userId} onChange={handleChange} placeholder="e.g. receiver2" required />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Password *</label>
              <Input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Min 8 chars" required />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Role *</label>
            <select
              name="roleCode"
              value={form.roleCode}
              onChange={handleChange}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              required
            >
              {createRoles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Full Name *</label>
              <Input name="name" value={form.name} onChange={handleChange} placeholder="Full name" required />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Email *</label>
              <Input name="email" type="email" value={form.email} onChange={handleChange} placeholder="Email address" required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Mobile</label>
              <Input name="mobileNumber" value={form.mobileNumber} onChange={handleChange} placeholder="Mobile number" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Designation</label>
              <Input name="designation" value={form.designation} onChange={handleChange} placeholder="Job title" />
            </div>
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Office</label>
            <select
              name="officeId"
              value={form.officeId}
              onChange={handleChange}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="">Select office</option>
              {offices.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
          {err && <p className="text-sm text-destructive">{err}</p>}
          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
            <Button type="submit" disabled={loading}>{loading ? "Creating…" : "Create User"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ── Edit User Modal ──────────────────────────────────────────────────────────

function EditUserModal({
  user,
  open,
  onClose,
  onUpdated,
  offices,
  canEditAdmin,
}: {
  user: UserRecord | null;
  open: boolean;
  onClose: () => void;
  onUpdated: () => void;
  offices: Office[];
  canEditAdmin: boolean;
}) {
  const [form, setForm] = useState({ name: "", email: "", mobileNumber: "", designation: "", officeId: "", roleCode: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (user) {
      setForm({
        name: user.registration?.name ?? "",
        email: user.registration?.email ?? "",
        mobileNumber: user.registration?.mobileNumber ?? "",
        designation: user.registration?.designation ?? "",
        officeId: user.registration?.office?.id ?? "",
        roleCode: user.role.code,
        password: "",
      });
      setErr("");
    }
  }, [user]);

  if (!user) return null;

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setErr("");
    setLoading(true);
    try {
      const body: Record<string, string | null | undefined> = {
        name: form.name,
        email: form.email,
        mobileNumber: form.mobileNumber || null,
        designation: form.designation || null,
        officeId: form.officeId || null,
        roleCode: form.roleCode !== user.role.code ? form.roleCode : undefined,
        password: form.password ? form.password : undefined,
      };
      const res = await fetch(`/api/v1/admin/users/${user.id}`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) { setErr(json.message ?? "Error updating user"); return; }
      onUpdated();
      onClose();
    } catch {
      setErr("Network error");
    } finally {
      setLoading(false);
    }
  }

  const isReadOnly = !canEditAdmin && (user.role.code === "R001" || user.role.code === "R002");
  const editableRoles = canEditAdmin
    ? ROLE_OPTIONS.filter((r) => r.value && r.value !== "R001")
    : ROLE_OPTIONS.filter((r) => ["R003", "R004"].includes(r.value));

  return (
    <Dialog open={open} onOpenChange={(isOpen: boolean) => !isOpen && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit User — {user.userId}</DialogTitle>
        </DialogHeader>
        {isReadOnly ? (
          <div className="text-sm text-muted-foreground py-4">You do not have permission to edit this user.</div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 mt-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Full Name *</label>
                <Input name="name" value={form.name} onChange={handleChange} required />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Email *</label>
                <Input name="email" type="email" value={form.email} onChange={handleChange} required />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Mobile</label>
                <Input name="mobileNumber" value={form.mobileNumber} onChange={handleChange} />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Designation</label>
                <Input name="designation" value={form.designation} onChange={handleChange} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-muted-foreground">Role</label>
                <select
                  name="roleCode"
                  value={form.roleCode}
                  onChange={handleChange}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  {editableRoles.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Office</label>
                <select
                  name="officeId"
                  value={form.officeId}
                  onChange={handleChange}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="">Select office</option>
                  {offices.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">New Password (leave blank to keep current)</label>
              <Input name="password" type="password" value={form.password} onChange={handleChange} placeholder="Min 8 chars" />
            </div>
            {err && <p className="text-sm text-destructive">{err}</p>}
            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={onClose} disabled={loading}>Cancel</Button>
              <Button type="submit" disabled={loading}>{loading ? "Saving…" : "Save Changes"}</Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────

export default function AdminUsersPage() {
  const router = useRouter();
  const { session } = useAuth();
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 15;

  const [createOpen, setCreateOpen] = useState(false);
  const [editUser, setEditUser] = useState<UserRecord | null>(null);
  const [offices, setOffices] = useState<Office[]>([]);

  const [statusLoading, setStatusLoading] = useState<string | null>(null);

  const isSuperAdmin = session?.roleCode === "R001";

  useEffect(() => {
    if (session && !["R001", "R002"].includes(session.roleCode)) {
      router.replace("/dashboard");
    }
  }, [session, router]);

  // Fetch offices once for dropdowns
  useEffect(() => {
    fetch("/api/v1/admin/offices?limit=200&status=Active", { headers: authHeaders() })
      .then((r) => r.json())
      .then((j) => setOffices(j.data?.offices ?? []))
      .catch(() => {});
  }, []);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (search) params.set("q", search);
      if (roleFilter) params.set("roleCode", roleFilter);
      if (statusFilter) params.set("status", statusFilter);
      const res = await fetch(`/api/v1/admin/users?${params}`, { headers: authHeaders() });
      if (res.ok) {
        const { data } = await res.json();
        setUsers(data.users ?? []);
        setTotal(data.pagination?.total ?? 0);
        setTotalPages(data.pagination?.totalPages ?? 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter, statusFilter]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);
  useRefreshOnPageShow(fetchUsers);
  useEffect(() => { setPage(1); }, [search, roleFilter, statusFilter]);

  async function handleToggleStatus(user: UserRecord) {
    const newStatus = user.status === "active" ? "inactive" : "active";
    setStatusLoading(user.id);
    try {
      const res = await fetch(`/api/v1/admin/users/${user.id}/status`, {
        method: "PATCH",
        headers: authHeaders(),
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) fetchUsers();
    } finally {
      setStatusLoading(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Staff Users</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage system staff accounts</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="gap-1.5">
          <Plus size={16} /> New User
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[220px]">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && setSearch(searchInput.trim())}
              placeholder="Search by name, user ID or email…"
              className="pl-8"
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => setSearch(searchInput.trim())}>
            <Search size={14} />
          </Button>
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          {ROLE_OPTIONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          {STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <Button variant="ghost" size="sm" onClick={fetchUsers} disabled={loading}>
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
        </Button>
        <span className="text-sm text-muted-foreground ml-auto">{total} user{total !== 1 ? "s" : ""}</span>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-white dark:bg-zinc-900 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-zinc-50 dark:bg-zinc-800">
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">User ID</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Name</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Email</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Role</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Office</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
              <th className="px-4 py-3 text-left font-medium text-muted-foreground">Created</th>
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
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-muted-foreground">
                  <UserCog size={32} className="mx-auto mb-2 opacity-30" />
                  No users found
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.id} className="border-b border-border last:border-0 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs font-semibold">{user.userId}</td>
                  <td className="px-4 py-3">{user.registration?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{user.registration?.email ?? "—"}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${ROLE_COLORS[user.role.code] ?? "bg-gray-100 text-gray-700"}`}>
                      {user.role.code}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{user.registration?.office?.name ?? "—"}</td>
                  <td className="px-4 py-3">
                    <Badge variant={user.status === "active" ? "default" : "secondary"}>
                      {user.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {format(new Date(user.createdOn), "dd MMM yyyy")}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0"
                        onClick={() => setEditUser(user)}
                        title="Edit user"
                      >
                        <Pencil size={13} />
                      </Button>
                      {user.userId !== session?.userId && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className={`h-7 w-7 p-0 ${user.status === "active" ? "text-destructive hover:text-destructive" : "text-green-600 hover:text-green-600"}`}
                          onClick={() => handleToggleStatus(user)}
                          disabled={statusLoading === user.id}
                          title={user.status === "active" ? "Deactivate" : "Activate"}
                        >
                          {statusLoading === user.id ? <RefreshCw size={13} className="animate-spin" /> : <Power size={13} />}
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

      {/* Modals */}
      <CreateUserModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={fetchUsers}
        offices={offices}
        canCreateAdmin={isSuperAdmin}
      />
      <EditUserModal
        user={editUser}
        open={!!editUser}
        onClose={() => setEditUser(null)}
        onUpdated={fetchUsers}
        offices={offices}
        canEditAdmin={isSuperAdmin}
      />
    </div>
  );
}
