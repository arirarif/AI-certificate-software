"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { StatusBadge } from "@/components/application/StatusBadge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { ArrowLeft, AlertTriangle } from "lucide-react";

interface ApplicationSummary {
  id: string;
  referenceNo?: string | null;
  productName?: string | null;
  status: string;
}

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("access_token") ?? "" : "";
}

export default function ReviewRequestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { session } = useAuth();
  const [app, setApp] = useState<ApplicationSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [cause, setCause] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (session && session.roleCode !== "R005") {
      router.replace("/dashboard");
      return;
    }
    async function fetchApp() {
      const res = await fetch(`/api/v1/applications/${id}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        const { data } = await res.json();
        setApp({ id: data.id, referenceNo: data.referenceNo, productName: data.productName, status: data.status });
      } else {
        toast.error("Application not found");
        router.push("/dashboard/applications");
      }
      setLoading(false);
    }
    fetchApp();
  }, [id, router, session]);

  const canReview = app && ["APPROVED", "APPROVED_HEARING", "REJECTED"].includes(app.status);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (cause.trim().length < 20) {
      toast.error("Please provide a detailed reason (at least 20 characters)");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/applications/${id}/review`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ cause }),
      });
      const json = await res.json();
      if (res.ok) {
        toast.success("Review request submitted successfully");
        router.push(`/dashboard/applications/${id}`);
      } else {
        toast.error(json.message ?? "Failed to submit review request");
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48 text-muted-foreground">
        Loading…
      </div>
    );
  }

  if (!app) return null;

  return (
    <div className="max-w-2xl">
      {/* Back */}
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4 transition-colors"
      >
        <ArrowLeft className="size-4" />
        Back to Application
      </button>

      <div className="mb-6">
        <h1 className="text-2xl font-semibold">Request Review</h1>
        <p className="text-muted-foreground text-sm mt-1">
          {app.referenceNo ?? "Draft"} · {app.productName ?? "Untitled"} ·{" "}
          <StatusBadge status={app.status} size="sm" />
        </p>
      </div>

      {!canReview ? (
        <div className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/30 p-5 flex gap-3">
          <AlertTriangle className="size-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-medium text-amber-800 dark:text-amber-300">Review not available</p>
            <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">
              Review requests can only be submitted for Approved or Rejected applications.
              The current status of this application is{" "}
              <span className="font-medium">{app.status}</span>.
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">
            A review request will transition your application to{" "}
            <span className="font-medium text-foreground">Under Review</span> status. The reviewing
            authority will examine the grounds for review and communicate the outcome.
          </div>

          <div className="space-y-2">
            <Label htmlFor="cause">
              Grounds for Review <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="cause"
              rows={6}
              placeholder="Describe the specific grounds on which you are requesting a review. Include any new information, errors in the original decision, or legal provisions you believe were not considered…"
              value={cause}
              onChange={(e) => setCause(e.target.value)}
              required
              minLength={20}
            />
            <p className="text-xs text-muted-foreground">
              Minimum 20 characters. Be specific and factual.
            </p>
          </div>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Submitting…" : "Submit Review Request"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
