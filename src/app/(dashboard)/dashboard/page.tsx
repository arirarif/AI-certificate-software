"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";

const ROLE_HOME: Record<string, string> = {
  R001: "/dashboard/admin",
  R002: "/dashboard/admin",
  R003: "/dashboard/receiver",
  R004: "/dashboard/approver",
  R005: "/dashboard/applications",
};

export default function DashboardPage() {
  const { session, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && session) {
      router.replace(ROLE_HOME[session.roleCode] ?? "/dashboard/profile");
    } else if (!loading && !session) {
      router.replace("/sign-in");
    }
  }, [session, loading, router]);

  return null;
}
