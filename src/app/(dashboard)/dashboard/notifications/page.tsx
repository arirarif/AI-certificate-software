"use client";

import { useState, useEffect, useCallback } from "react";
import { useRefreshOnPageShow } from "@/hooks/useRefreshOnPageShow";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Bell, BellOff, CheckCheck, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface Notification {
  id: string;
  message: string;
  isRead: boolean;
  createdOn: string;
}

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("access_token") ?? "" : "";
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const limit = 20;

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      const res = await fetch(`/api/v1/users/notifications?${params}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        const { data } = await res.json();
        setNotifications(data.notifications ?? []);
        setTotal(data.pagination?.total ?? 0);
      }
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);
  useRefreshOnPageShow(fetchNotifications);

  async function markAllRead() {
    await fetch("/api/v1/users/notifications/read-all", {
      method: "POST",
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  async function markRead(id: string) {
    await fetch("/api/v1/users/notifications/read", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${getToken()}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ id }),
    });
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
  }

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const unread = notifications.filter((n) => !n.isRead).length;

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold">Notifications</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {unread > 0 ? `${unread} unread notification${unread !== 1 ? "s" : ""}` : "All caught up"}
          </p>
        </div>
        {unread > 0 && (
          <Button variant="outline" size="sm" onClick={markAllRead}>
            <CheckCheck size={14} className="mr-2" />
            Mark all read
          </Button>
        )}
      </div>

      <div className="space-y-2">
        {loading ? (
          <div className="py-16 text-center text-muted-foreground text-sm">Loading…</div>
        ) : notifications.length === 0 ? (
          <div className="py-16 text-center text-muted-foreground text-sm">
            <BellOff size={32} className="mx-auto mb-3 opacity-30" />
            No notifications yet.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={cn(
                "flex items-start gap-3 rounded-lg border p-4 transition-colors",
                n.isRead
                  ? "bg-card text-muted-foreground"
                  : "bg-blue-50 border-blue-200 dark:bg-blue-950 dark:border-blue-800"
              )}
            >
              <div
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full mt-0.5",
                  n.isRead ? "bg-muted text-muted-foreground" : "bg-blue-100 text-blue-600"
                )}
              >
                <Bell size={14} />
              </div>
              <div className="flex-1 min-w-0">
                <p className={cn("text-sm", !n.isRead && "font-medium text-foreground")}>{n.message}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {format(new Date(n.createdOn), "dd MMM yyyy, hh:mm a")}
                </p>
              </div>
              {!n.isRead && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs shrink-0"
                  onClick={() => markRead(n.id)}
                >
                  Mark read
                </Button>
              )}
            </div>
          ))
        )}
      </div>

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
