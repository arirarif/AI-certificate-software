"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { useRefreshOnPageShow } from "@/hooks/useRefreshOnPageShow";
import {
  Users, FileText, CheckCircle, XCircle, Clock, Activity,
  ShieldCheck, ChevronRight,
} from "lucide-react";

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("access_token") ?? "" : "";
}

interface Summary {
  total: number;
  approved: number;
  rejected: number;
  pending: number;
  inProgress: number;
}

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
    <div className="rounded-xl border bg-white dark:bg-zinc-900 p-5 flex items-center gap-4 shadow-sm">
      <div className={`rounded-lg p-3 ${color}`}>
        <Icon size={20} />
      </div>
      <div>
        <p className="text-2xl font-bold">{value}</p>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

const QUICK_LINKS = [
  { label: "Manage Users", href: "/dashboard/admin/users", icon: Users },
  { label: "Submitters", href: "/dashboard/admin/applicants", icon: ShieldCheck },
  { label: "Email Templates", href: "/dashboard/admin/email-templates", icon: FileText },
  { label: "Offices & Jurisdictions", href: "/dashboard/admin/offices", icon: Activity },
  { label: "Calendar", href: "/dashboard/admin/calendar", icon: Clock },
  { label: "Activity Log", href: "/dashboard/admin/activity-log", icon: Activity },
];

export default function AdminOverviewPage() {
  const { session, loading } = useAuth();
  const router = useRouter();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [fetching, setFetching] = useState(true);

  const fetchSummary = useCallback(async () => {
    setFetching(true);
    try {
      const res = await fetch("/api/v1/reports/summary", {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        const json = await res.json();
        setSummary(json.data?.summary ?? null);
      }
    } catch {
      // non-fatal
    } finally {
      setFetching(false);
    }
  }, []);

  useEffect(() => {
    if (!loading && !session) {
      router.replace("/sign-in");
      return;
    }
    if (!loading && session && !["R001", "R002"].includes(session.roleCode)) {
      router.replace("/dashboard");
    }
    if (!loading && session) {
      fetchSummary();
    }
  }, [loading, session, router, fetchSummary]);

  useRefreshOnPageShow(fetchSummary);

  if (loading || fetching) {
    return (
      <div className="flex items-center justify-center h-40 text-muted-foreground text-sm">
        Loading…
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold">Admin Overview</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Welcome back, {session?.name}. Here&apos;s a snapshot of the NEXUS platform.
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        <StatCard
          icon={FileText}
          label="Total Submissions"
          value={summary?.total ?? "—"}
          color="bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"
        />
        <StatCard
          icon={CheckCircle}
          label="Certified"
          value={summary?.approved ?? "—"}
          color="bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
        />
        <StatCard
          icon={XCircle}
          label="Rejected"
          value={summary?.rejected ?? "—"}
          color="bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
        />
        <StatCard
          icon={Clock}
          label="Pending"
          value={summary?.pending ?? "—"}
          color="bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
        />
        <StatCard
          icon={Activity}
          label="In Progress"
          value={summary?.inProgress ?? "—"}
          color="bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300"
        />
      </div>

      {/* Quick links */}
      <div>
        <h2 className="text-base font-semibold mb-3">Quick Access</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {QUICK_LINKS.map(({ label, href, icon: Icon }) => (
            <button
              key={href}
              onClick={() => router.push(href)}
              className="flex items-center justify-between rounded-lg border bg-white dark:bg-zinc-900 px-4 py-3 text-sm font-medium hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors shadow-sm text-left"
            >
              <span className="flex items-center gap-2.5">
                <Icon size={16} className="text-muted-foreground" />
                {label}
              </span>
              <ChevronRight size={14} className="text-muted-foreground" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
