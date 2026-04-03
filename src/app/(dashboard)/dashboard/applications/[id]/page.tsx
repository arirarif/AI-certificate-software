"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { StatusBadge } from "@/components/application/StatusBadge";
import { ActivityTimeline } from "@/components/application/ActivityTimeline";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { format } from "date-fns";
import { ArrowLeft, Send, X, Award, Calendar } from "lucide-react";

interface RulingData {
  rulingNo: string;
  hsCode: string | null;
  decisionText: string | null;
  conditions: string | null;
  decisionDate: string | null;
  issuedBy: string | null;
}

interface ApplicationDetail {
  id: string;
  referenceNo?: string | null;
  category?: string | null;
  applicantType?: string | null;
  contactPersonName?: string | null;
  designation?: string | null;
  companyName?: string | null;
  firmCompanyPersonAddress?: string | null;
  bin?: string | null;
  identNo?: string | null;
  mobile?: string | null;
  telephone?: string | null;
  faxNo?: string | null;
  productName?: string | null;
  productBrandModelNo?: string | null;
  productCountryOfOrigin?: string | null;
  productArtPartNo?: string | null;
  productManufacturer?: string | null;
  productUsage?: string | null;
  productForm?: string | null;
  productComposition?: string | null;
  productTechnicalCharacteristics?: string | null;
  productPackagingDetails?: string | null;
  hsCode?: string | null;
  hsCodeProposedByApplicant?: string | null;
  customsStation?: string | null;
  importExport?: string | null;
  status: string;
  submittedOn?: string | null;
  createdOn: string;
  history: {
    id: string;
    changeType?: string | null;
    changedBy?: string | null;
    changedOn: string;
    previousData: Record<string, unknown>;
  }[];
}

function Row({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex gap-2 py-1.5 border-b border-border/50 last:border-0">
      <span className="text-muted-foreground text-sm w-52 shrink-0">{label}</span>
      <span className="text-sm">{value}</span>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border p-4">
      <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
        {title}
      </h3>
      <div className="space-y-0">{children}</div>
    </div>
  );
}

function getToken() {
  return typeof window !== "undefined" ? localStorage.getItem("access_token") ?? "" : "";
}

export default function ApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { session } = useAuth();
  const [app, setApp] = useState<ApplicationDetail | null>(null);
  const [ruling, setRuling] = useState<RulingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  const isApplicant = session?.roleCode === "R005";
  const canSubmit = isApplicant && app?.status === "DRAFT";
  const canWithdraw = isApplicant && (app?.status === "DRAFT" || app?.status === "SUBMITTED");
  const canEdit = isApplicant && app?.status === "DRAFT";
  const canReview = isApplicant && ["APPROVED", "REJECTED"].includes(app?.status ?? "");
  const canResubmit = isApplicant && app?.status === "DOCUMENT_REQUIRED";
  const canSubmitPendingDocs = isApplicant && app?.status === "PENDING";
  const canSubmitReviewDocs = isApplicant && app?.status === "REVIEW_DOCUMENT_REQUIRED";

  useEffect(() => {
    async function fetch_() {
      const res = await fetch(`/api/v1/applications/${id}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        const { data } = await res.json();
        setApp(data);
        // Fetch ruling if approved
        if (["APPROVED", "REVIEW", "REVIEW_DOCUMENT_REQUIRED", "REVIEW_DOCUMENT_RECEIVED", "REVIEW_REJECTED"].includes(data.status)) {
          fetch(`/api/v1/applications/${id}/ruling`, {
            headers: { Authorization: `Bearer ${getToken()}` },
          })
            .then((r) => r.json())
            .then((rj) => { if (rj.success) setRuling(rj.data); })
            .catch(() => {});
        }
      } else {
        toast.error("Application not found");
        router.push("/dashboard/applications");
      }
      setLoading(false);
    }
    fetch_();
  }, [id, router]);

  async function handleSubmit() {
    setActing(true);
    try {
      const res = await fetch(`/api/v1/applications/${id}/submit`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const json = await res.json();
      if (res.ok) {
        toast.success("Application submitted!");
        setApp((prev) => prev ? { ...prev, status: "SUBMITTED" } : prev);
      } else {
        toast.error(json.message ?? "Failed to submit");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setActing(false);
    }
  }

  async function handleWithdraw() {
    if (!confirm("Are you sure you want to withdraw this application? This cannot be undone.")) return;
    setActing(true);
    try {
      const res = await fetch(`/api/v1/applications/${id}/withdraw`, {
        method: "POST",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      const json = await res.json();
      if (res.ok) {
        toast.success("Application withdrawn");
        setApp((prev) => prev ? { ...prev, status: "WITHDRAWN" } : prev);
      } else {
        toast.error(json.message ?? "Failed to withdraw");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setActing(false);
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
    <div className="max-w-4xl">
      {/* Back + header */}
      <div className="flex items-start justify-between mb-6">
        <div>
          <button
            onClick={() => router.back()}
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-2 transition-colors"
          >
            <ArrowLeft className="size-4" />
            Back
          </button>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold">
              {app.referenceNo ?? "Draft Application"}
            </h1>
            <StatusBadge status={app.status} />
          </div>
          <p className="text-muted-foreground text-sm mt-1">
            {app.productName ?? "No product name set"} ·{" "}
            {app.submittedOn
              ? `Submitted ${format(new Date(app.submittedOn), "dd MMM yyyy")}`
              : `Created ${format(new Date(app.createdOn), "dd MMM yyyy")}`}
          </p>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          {canEdit && (
            <Button
              variant="outline"
              onClick={() => router.push(`/dashboard/applications/${id}/edit`)}
            >
              Edit
            </Button>
          )}
          {canReview && (
            <Button
              variant="outline"
              onClick={() => router.push(`/dashboard/applications/${id}/review`)}
            >
              Request Re-evaluation
            </Button>
          )}
          {canResubmit && (
            <Button
              variant="outline"
              disabled={acting}
              onClick={async () => {
                setActing(true);
                try {
                  const res = await fetch(`/api/v1/applications/${id}/resubmit`, {
                    method: "POST",
                    headers: { Authorization: `Bearer ${getToken()}` },
                  });
                  const json = await res.json();
                  if (res.ok) {
                    toast.success("Documents resubmitted");
                    setApp((prev) => prev ? { ...prev, status: "RECEIVED_DOCUMENTS" } : prev);
                  } else {
                    toast.error(json.message ?? "Failed");
                  }
                } catch { toast.error("Network error"); }
                finally { setActing(false); }
              }}
            >
              Resubmit Documents
            </Button>
          )}
          {canSubmitPendingDocs && (
            <Button
              variant="outline"
              disabled={acting}
              onClick={async () => {
                setActing(true);
                try {
                  const res = await fetch(`/api/v1/applications/${id}/submit-pending-documents`, {
                    method: "POST",
                    headers: { Authorization: `Bearer ${getToken()}` },
                  });
                  const json = await res.json();
                  if (res.ok) {
                    toast.success("Documents submitted to approver");
                    setApp((prev) => prev ? { ...prev, status: "FOR_APPROVAL" } : prev);
                  } else {
                    toast.error(json.message ?? "Failed");
                  }
                } catch { toast.error("Network error"); }
                finally { setActing(false); }
              }}
            >
              Submit Pending Documents
            </Button>
          )}
          {canSubmitReviewDocs && (
            <Button
              variant="outline"
              disabled={acting}
              onClick={async () => {
                setActing(true);
                try {
                  const res = await fetch(`/api/v1/applications/${id}/submit-review-documents`, {
                    method: "POST",
                    headers: { Authorization: `Bearer ${getToken()}` },
                  });
                  const json = await res.json();
                  if (res.ok) {
                    toast.success("Review documents submitted");
                    setApp((prev) => prev ? { ...prev, status: "REVIEW_DOCUMENT_RECEIVED" } : prev);
                  } else {
                    toast.error(json.message ?? "Failed");
                  }
                } catch { toast.error("Network error"); }
                finally { setActing(false); }
              }}
            >
              Submit Review Documents
            </Button>
          )}
          {canSubmit && (
            <Button disabled={acting} onClick={handleSubmit}>
              <Send className="size-4 mr-1.5" />
              Submit
            </Button>
          )}
          {canWithdraw && (
            <Button variant="outline" disabled={acting} onClick={handleWithdraw}>
              <X className="size-4 mr-1.5" />
              Withdraw
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Main content */}
        <div className="lg:col-span-2 space-y-5">
          <Section title="Submitter Information">
            <Row label="Applicant Type" value={app.applicantType} />
            <Row label="Primary Contact" value={app.contactPersonName} />
            <Row label="Designation" value={app.designation} />
            <Row label="Organisation / Institution" value={app.companyName} />
            <Row label="Address" value={app.firmCompanyPersonAddress} />
            <Row label="Organisation ID (OID)" value={app.bin} />
            <Row label="Passport / National ID" value={app.identNo} />
            <Row label="Mobile" value={app.mobile} />
            <Row label="Telephone" value={app.telephone} />
            <Row label="Fax No." value={app.faxNo} />
          </Section>

          <Section title="AI System / Model Details">
            <Row label="AI System / Model Name" value={app.productName} />
            <Row label="Version / Build No." value={app.productBrandModelNo} />
            <Row label="Reference / Part No." value={app.productArtPartNo} />
            <Row label="Country of Development" value={app.productCountryOfOrigin} />
            <Row label="Developing Organisation / Lab" value={app.productManufacturer} />
            <Row label="Form / State" value={app.productForm} />
            <Row label="Deployment Use Case" value={app.productUsage} />
            <Row label="Architecture Overview" value={app.productComposition} />
            <Row label="Technical Characteristics" value={app.productTechnicalCharacteristics} />
            <Row label="Documentation Details" value={app.productPackagingDetails} />
            <Row label="ISO/IEC Code (Proposed)" value={app.hsCodeProposedByApplicant} />
            <Row label="ISO/IEC Code (Official)" value={app.hsCode} />
            <Row label="Review Jurisdiction / Office" value={app.customsStation} />
            <Row label="Deployment Scope" value={app.importExport} />
            <Row label="Category" value={app.category} />
          </Section>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          {/* Ruling card */}
          {ruling && (
            <div className="rounded-lg border border-green-200 bg-green-50 p-4 dark:border-green-800 dark:bg-green-950/30">
              <div className="flex items-center gap-2 mb-3">
                <Award size={16} className="text-green-600 dark:text-green-400" />
                <h3 className="text-sm font-semibold text-green-800 dark:text-green-300 uppercase tracking-wide">
                  Certificate Issued
                </h3>
              </div>
              <div className="space-y-1.5 text-sm">
                <div>
                  <span className="text-muted-foreground">Certificate ID: </span>
                  <span className="font-semibold text-green-800 dark:text-green-300">{ruling.rulingNo}</span>
                </div>
                {ruling.hsCode && (
                  <div>
                    <span className="text-muted-foreground">ISO/IEC Code: </span>
                    <span>{ruling.hsCode}</span>
                  </div>
                )}
                {ruling.decisionDate && (
                  <div className="flex items-center gap-1">
                    <Calendar size={12} className="text-muted-foreground" />
                    <span className="text-muted-foreground">
                      {format(new Date(ruling.decisionDate), "dd MMM yyyy")}
                    </span>
                  </div>
                )}
                {ruling.decisionText && (
                  <p className="mt-2 text-muted-foreground line-clamp-4">{ruling.decisionText}</p>
                )}
                {ruling.conditions && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    <span className="font-medium">Conditions:</span> {ruling.conditions}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Activity */}
          <div className="rounded-lg border p-4">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-4">
              Activity
            </h3>
            <ActivityTimeline history={app.history} />
          </div>
        </div>
      </div>
    </div>
  );
}
