"use client";

import { Bell, Moon, Sun, LogOut, ChevronDown, CheckCheck } from "lucide-react";
import { useTheme } from "next-themes";
import { useAuth } from "@/providers/AuthProvider";
import { useNotifications } from "@/hooks/useNotifications";
import { Button } from "@/components/ui/button";
import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

const ROLE_COLORS: Record<string, string> = {
  R001: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  R002: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  R003: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  R004: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  R005: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
};

export function Topbar() {
  const { session, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowNotifDropdown(false);
      }
    }
    if (showNotifDropdown) {
      document.addEventListener("mousedown", handleClick);
    }
    return () => document.removeEventListener("mousedown", handleClick);
  }, [showNotifDropdown]);

  return (
    <header className="flex h-16 items-center justify-between border-b border-zinc-200 bg-white px-6 dark:border-zinc-800 dark:bg-zinc-900">
      {/* Left: page title area (empty — pages set their own heading) */}
      <div />

      {/* Right: controls */}
      <div className="flex items-center gap-2">
        {/* Theme toggle */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="h-9 w-9 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
        >
          <Sun size={18} className="block dark:hidden" />
          <Moon size={18} className="hidden dark:block" />
        </Button>

        {/* Notification bell + dropdown */}
        <div className="relative" ref={dropdownRef}>
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50"
            onClick={() => setShowNotifDropdown((v) => !v)}
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Button>

          {showNotifDropdown && (
            <div className="absolute right-0 top-11 z-50 w-80 rounded-lg border border-zinc-200 bg-white shadow-lg dark:border-zinc-700 dark:bg-zinc-900">
              {/* Dropdown header */}
              <div className="flex items-center justify-between border-b border-zinc-100 px-4 py-2.5 dark:border-zinc-800">
                <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
                  Notifications
                  {unreadCount > 0 && (
                    <span className="ml-2 rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                      {unreadCount} new
                    </span>
                  )}
                </span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllRead}
                    className="flex items-center gap-1 text-xs text-blue-600 hover:underline dark:text-blue-400"
                  >
                    <CheckCheck size={12} />
                    Mark all read
                  </button>
                )}
              </div>

              {/* Notification list */}
              <ul className="max-h-72 overflow-y-auto">
                {notifications.length === 0 && (
                  <li className="py-8 text-center text-sm text-zinc-400">
                    No notifications
                  </li>
                )}
                {notifications.map((n) => (
                  <li
                    key={n.id}
                    onClick={() => { if (n.isMarked === "No") markRead(n.id); }}
                    className={cn(
                      "cursor-pointer border-b border-zinc-50 px-4 py-3 last:border-0 hover:bg-zinc-50 dark:border-zinc-800 dark:hover:bg-zinc-800",
                      n.isMarked === "No" && "bg-blue-50/40 dark:bg-blue-900/10"
                    )}
                  >
                    <div className="flex items-start gap-2">
                      {n.isMarked === "No" && (
                        <span className="mt-1.5 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-blue-500" />
                      )}
                      <div className={cn(n.isMarked !== "No" && "pl-3.5")}>
                        <p className="text-xs font-semibold leading-snug text-zinc-800 dark:text-zinc-200">
                          {n.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                          {n.message}
                        </p>
                        <p className="mt-1 text-[10px] text-zinc-400">
                          {formatDistanceToNow(new Date(n.createdOn), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="h-6 w-px bg-zinc-200 dark:bg-zinc-700" />

        {/* User menu */}
        <div className="flex items-center gap-2.5 pl-1">
          <div className="text-right">
            <p className="text-sm font-medium leading-none text-zinc-900 dark:text-zinc-50">
              {session?.name ?? "—"}
            </p>
            {session?.roleCode && (
              <span
                className={cn(
                  "mt-1 inline-block rounded px-1.5 py-0.5 text-[11px] font-semibold",
                  ROLE_COLORS[session.roleCode] ?? "bg-zinc-100 text-zinc-600"
                )}
              >
                {session.roleName}
              </span>
            )}
          </div>

          <Button
            variant="ghost"
            size="icon"
            onClick={signOut}
            className="h-9 w-9 text-zinc-500 hover:text-red-600 dark:text-zinc-400 dark:hover:text-red-400"
            title="Sign out"
          >
            <LogOut size={18} />
          </Button>
        </div>
      </div>
    </header>
  );
}
