"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, FileText, BookOpen, Bell, Users, Building2,
  CalendarDays, Mail, ClipboardList, Search, CheckCircle, XCircle,
  Headphones, Inbox, SendHorizontal, UserCog, Shield, BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  roles: string[];
  exact?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  // ── Shared
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: <LayoutDashboard size={18} />,
    roles: ["R001", "R002", "R003", "R004"],
    exact: true,
  },
  // ── Applicant
  {
    label: "My Submissions",
    href: "/dashboard/applications",
    icon: <FileText size={18} />,
    roles: ["R005"],
  },
  {
    label: "My Certificates",
    href: "/dashboard/rulings",
    icon: <BookOpen size={18} />,
    roles: ["R005"],
  },
  {
    label: "Instructions",
    href: "/dashboard/instructions",
    icon: <ClipboardList size={18} />,
    roles: ["R005"],
  },
  {
    label: "Notifications",
    href: "/dashboard/notifications",
    icon: <Bell size={18} />,
    roles: ["R005"],
  },
  // ── Receiver
  {
    label: "New Submissions",
    href: "/dashboard/receiver/new",
    icon: <Inbox size={18} />,
    roles: ["R003"],
  },
  {
    label: "Received",
    href: "/dashboard/receiver/received",
    icon: <CheckCircle size={18} />,
    roles: ["R003"],
  },
  {
    label: "Approved",
    href: "/dashboard/receiver/approved",
    icon: <SendHorizontal size={18} />,
    roles: ["R003"],
  },
  // ── Approver
  {
    label: "My Queue",
    href: "/dashboard/approver",
    icon: <Inbox size={18} />,
    roles: ["R004"],
  },
  {
    label: "All Applications",
    href: "/dashboard/approver/all",
    icon: <FileText size={18} />,
    roles: ["R004"],
  },
  {
    label: "Approved",
    href: "/dashboard/approver/approved",
    icon: <CheckCircle size={18} />,
    roles: ["R004"],
  },
  {
    label: "Rejected",
    href: "/dashboard/approver/rejected",
    icon: <XCircle size={18} />,
    roles: ["R004"],
  },
  {
    label: "Panel Reviews",
    href: "/dashboard/approver/hearings",
    icon: <Headphones size={18} />,
    roles: ["R004"],
  },
  {
    label: "Advanced Search",
    href: "/dashboard/approver/search",
    icon: <Search size={18} />,
    roles: ["R004", "R001", "R002"],
  },
  // ── Admin
  {
    label: "Users",
    href: "/dashboard/admin/users",
    icon: <Users size={18} />,
    roles: ["R001", "R002"],
  },
  {
    label: "Applicants",
    href: "/dashboard/admin/applicants",
    icon: <UserCog size={18} />,
    roles: ["R001", "R002"],
  },
  {
    label: "Offices",
    href: "/dashboard/admin/offices",
    icon: <Building2 size={18} />,
    roles: ["R001", "R002"],
  },
  {
    label: "Calendar",
    href: "/dashboard/admin/calendar",
    icon: <CalendarDays size={18} />,
    roles: ["R001", "R002"],
  },
  {
    label: "Email Templates",
    href: "/dashboard/admin/email-templates",
    icon: <Mail size={18} />,
    roles: ["R001"],
  },
  {
    label: "Reports",
    href: "/dashboard/approver/reports",
    icon: <BarChart3 size={18} />,
    roles: ["R001", "R002", "R004"],
  },
  {
    label: "Activity Log",
    href: "/dashboard/admin/activity-log",
    icon: <Shield size={18} />,
    roles: ["R001"],
  },
  {
    label: "All Applications",
    href: "/dashboard/admin/all-applications",
    icon: <ClipboardList size={18} />,
    roles: ["R001", "R002"],
  },
];

export function Sidebar() {
  const pathname = usePathname();
  const { session } = useAuth();

  const visible = NAV_ITEMS.filter(
    (item) => session && item.roles.includes(session.roleCode)
  );

  return (
    <aside className="flex h-full w-60 flex-col border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      {/* Logo */}
      <div className="flex h-16 items-center gap-2.5 border-b border-zinc-200 px-5 dark:border-zinc-800">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-900 dark:bg-zinc-100">
          <span className="text-sm font-bold text-white dark:text-zinc-900">A</span>
        </div>
        <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
          Arir System
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
        {visible.map((item) => {
          const active = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50"
                  : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-50"
              )}
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Profile link at bottom */}
      <div className="border-t border-zinc-200 dark:border-zinc-800 p-3">
        <Link
          href="/dashboard/profile"
          className={cn(
            "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
            pathname === "/dashboard/profile"
              ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50"
              : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-50"
          )}
        >
          <UserCog size={18} />
          Profile
        </Link>
      </div>
    </aside>
  );
}
