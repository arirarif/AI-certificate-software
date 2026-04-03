import useSWR from "swr";
import { useCallback } from "react";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  referenceId?: string;
  referenceName?: string;
  isMarked: "Yes" | "No";
  createdOn: string;
}

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("access_token") ?? "" : "";
}

async function fetchNotifications(url: string): Promise<{ items: NotificationItem[]; unread: number }> {
  const token = getToken();
  if (!token) return { items: [], unread: 0 };
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) return { items: [], unread: 0 };
  const json = await res.json();
  const items: NotificationItem[] = json.data?.notifications ?? json.data ?? [];
  const unread = items.filter((n) => n.isMarked === "No").length;
  return { items, unread };
}

export function useNotifications(pollIntervalMs = 30_000) {
  const { data, mutate } = useSWR(
    "/api/v1/users/notifications?limit=20",
    fetchNotifications,
    {
      refreshInterval: pollIntervalMs,
      revalidateOnFocus: true,
      dedupingInterval: 5_000,
    }
  );

  const markRead = useCallback(
    async (id: string) => {
      const token = getToken();
      if (!token) return;
      await fetch("/api/v1/users/notifications/read", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ id }),
      });
      mutate();
    },
    [mutate]
  );

  const markAllRead = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    await fetch("/api/v1/users/notifications/read-all", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    mutate();
  }, [mutate]);

  return {
    notifications: data?.items ?? [],
    unreadCount: data?.unread ?? 0,
    markRead,
    markAllRead,
    refresh: mutate,
  };
}
