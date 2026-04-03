"use client";

import { useAuth } from "@/providers/AuthProvider";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { ApplicationWizard } from "@/components/application/ApplicationWizard";

export default function NewApplicationPage() {
  const { session, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && session && session.roleCode !== "R005") {
      router.replace("/dashboard");
    }
  }, [session, loading, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground">
        Loading…
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold">New Application</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Apply for an AI Safety Certificate
        </p>
      </div>
      <ApplicationWizard />
    </div>
  );
}
