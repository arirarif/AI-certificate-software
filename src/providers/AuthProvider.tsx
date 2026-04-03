"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { UserSession, Notification } from "@/types";

interface AuthContextValue {
  session: UserSession | null;
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  signOut: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [session, setSession] = useState<UserSession | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const getToken = () =>
    typeof window !== "undefined"
      ? localStorage.getItem("access_token") ?? ""
      : "";

  const fetchInfo = useCallback(async () => {
    const token = getToken();
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/v1/users/info", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        setLoading(false);
        router.replace("/sign-in");
        return;
      }
      const { data } = await res.json();
      setSession({
        loginId: data.login_id,
        userId: data.user_id,
        roleCode: data.role.code,
        roleName: data.role.name,
        name: data.profile?.name ?? data.user_id,
        email: data.profile?.email ?? "",
      });
      setNotifications(data.notifications ?? []);
      setUnreadCount(data.unread_count ?? 0);
    } catch {
      // network error — stay on page
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchInfo();
  }, [fetchInfo]);

  const refreshNotifications = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    try {
      const res = await fetch("/api/v1/users/info", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const { data } = await res.json();
        setNotifications(data.notifications ?? []);
        setUnreadCount(data.unread_count ?? 0);
      }
    } catch {}
  }, []);

  const signOut = useCallback(async () => {
    const token = getToken();
    if (token) {
      await fetch("/api/v1/auth/signout", {
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    setSession(null);
    router.replace("/sign-in");
  }, [router]);

  return (
    <AuthContext.Provider
      value={{ session, notifications, unreadCount, loading, signOut, refreshNotifications }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
