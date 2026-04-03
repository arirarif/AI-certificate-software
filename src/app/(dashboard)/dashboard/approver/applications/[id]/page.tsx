"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { StatusBadge } from "@/components/application/StatusBadge";
import { ActivityTimeline } from "@/components/application/ActivityTimeline";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  Clock,
  Calendar,
  CheckSquare,
  RotateCcw,
  FileSearch,
} from "lucide-react";

interface ApplicationDetail {
  id: string;
  referenceNo?: string | null;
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
  productManufacturer?: string | null;
  productUsage?: string | null;
  hsCode?: string | null;
  hsCodeProposedByApplicant?: string | null;
  customsStation?: string | null;
  importExport?: string | null;
  status: string;
  submittedOn?: string | null;
  sentForApprovalOn?: string | null;
  approvedOn?: string | null;
  approvedBy?: string | null;
  rejectedOn?: string | null;
  rejectedBy?: string | null;
  rejectionCause?: { cause?: string } | null;
  rulingNo?: string | null;
  rulingIssuedOn?: string | null;
  addlDocRemarks?: string | null;
  addlDocRequiredOn?: string | null;
  hearingRequiredOn?: string | null;
  hearingCompletedOn?: string | null;
  reviewSubmittedOn?: string | null;
  reviewCause?: { cause?: string } | null;
  reviewDecisionOn?: string | null;
  reviewDecisionBy?: string | null;
  reviewRejectionCause?: { cause?: string } | null;
  reviewDocRemarks?: { remarks?: string } | null;
  reviewDocRequiredOn?: string | null;
  createdOn: string;
  history: {
    id: string;
    changeType?: string | null;
    changedBy?: string | null;
    changedOn: string;
    previousData: Record<string, unknown>;
  }[];
}

type ModalType = "approve" | "reject" | "pending" | "schedule-hearing" | "approve-review" | "reject-review" | "request-review-docs" | null;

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

export default function ApproverApplicationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const { session } = useAuth();
  const [app, setApp] = useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [modal, setModal] = useState<ModalType>(null);

  // Approve modal fields
  const [rulingNo, setRulingNo] = useState("");
  const [hsCode, setHsCode] = useState("");
  const [decisionText, setDecisionText] = useState("");
  const [conditions, setConditions] = useState("");

  // Reject modal fields
  const [rejectCause, setRejectCause] = useState("");

  // Pending modal fields
  const [pendingRemarks, setPendingRemarks] = useState("");

  // Schedule hearing modal fields
  const [hearingDate, setHearingDate] = useState("");
  const [hearingVenue, setHearingVenue] = useState("");
  const [hearingNote, setHearingNote] = useState("");

  // Review cycle modal fields
  const [reviewRulingNo, setReviewRulingNo] = useState("");
  const [reviewDecisionText, setReviewDecisionText] = useState("");
  const [reviewRejectCause, setReviewRejectCause] = useState("");
  const [reviewDocRemarks, setReviewDocRemarks] = useState("");

  const isApprover = ["R001", "R002", "R004"].includes(session?.roleCode ?? "");
  const canApprove = isApprover && ["FOR_APPROVAL", "HEARING"].includes(app?.status ?? "");
  const canReject = isApprover && ["FOR_APPROVAL", "HEARING"].includes(app?.status ?? "");
  const canPending = isApprover && app?.status === "FOR_APPROVAL";
  const canScheduleHearing = isApprover && app?.status === "FOR_APPROVAL";
  const canCompleteHearing = isApprover && app?.status === "HEARING";

  const reviewStatuses = ["REVIEW", "REVIEW_DOCUMENT_RECEIVED"];
  const canApproveReview = isApprover && reviewStatuses.includes(app?.status ?? "");
  const canRejectReview = isApprover && reviewStatuses.includes(app?.status ?? "");
  const canRequestReviewDocs = isApprover && reviewStatuses.includes(app?.status ?? "");

  useEffect(() => {
    if (session && !isApprover) {
      router.replace("/dashboard");
    }
  }, [session, isApprover, router]);

  useEffect(() => {
    async function fetchApp() {
      const res = await fetch(`/api/v1/applications/${id}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (res.ok) {
        const { data } = await res.json();
        setApp(data);
      } else {
        toast.error("Application not found");
        router.push("/dashboard/approver");
      }
      setLoading(false);
    }
    fetchApp();
  }, [id, router]);

  async function refetchApp() {
    const r = await fetch(`/api/v1/applications/${id}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    if (r.ok) setApp((await r.json()).data);
  }

  async function postAction(action: string, body: Record<string, unknown> = {}) {
    setActing(true);
    try {
      const res = await fetch(`/api/v1/applications/${id}/${action}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (res.ok) {
        toast.success(json.message ?? "Done");
        setModal(null);
        setRulingNo(""); setHsCode(""); setDecisionText(""); setConditions("");
        setRejectCause(""); setPendingRemarks("");
        setHearingDate(""); setHearingVenue(""); setHearingNote("");
        setReviewRulingNo(""); setReviewDecisionText(""); setReviewRejectCause(""); setReviewDocRemarks("");
        await refetchApp();
      } else {
        toast.error(json.message ?? "Action failed");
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
    <div className="max-w-4xl space-y-6 p-6">
      {/* Back + header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <button
            onClick={() => router.push("/dashboard/approver")}
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-2 transition-colors"
          >
            <ArrowLeft className="size-4" />
            Back to Queue
          </button>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold">
              {app.referenceNo ?? "Application"}
            </h1>
            <StatusBadge status={app.status} />
          </div>
          {app.sentForApprovalOn && (
            <p className="text-sm text-muted-foreground mt-1">
              Sent for approval {format(new Date(app.sentForApprovalOn), "dd MMM yyyy, hh:mm a")}
            </p>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex gap-2 flex-wrap justify-end">
          {canApprove && (
            <Button
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              disabled={acting}
              onClick={() => setModal("approve")}
            >
              <CheckCircle size={14} className="mr-1" />
              Approve
            </Button>
          )}
          {canReject && (
            <Button
              size="sm"
              variant="destructive"
              disabled={acting}
              onClick={() => setModal("reject")}
            >
              <XCircle size={14} className="mr-1" />
              Reject
            </Button>
          )}
          {canPending && (
            <Button
              size="sm"
              variant="outline"
              disabled={acting}
              onClick={() => setModal("pending")}
            >
              <Clock size={14} className="mr-1" />
              Request Docs
            </Button>
          )}
          {canScheduleHearing && (
            <Button
              size="sm"
              variant="outline"
              disabled={acting}
              onClick={() => setModal("schedule-hearing")}
            >
              <Calendar size={14} className="mr-1" />
              Schedule Panel Review
            </Button>
          )}
          {canCompleteHearing && (
            <Button
              size="sm"
              variant="outline"
              disabled={acting}
              onClick={() => {
                if (confirm("Mark the hearing as completed?")) {
                  postAction("complete-hearing");
                }
              }}
            >
              <CheckSquare size={14} className="mr-1" />
              Complete Panel Review
            </Button>
          )}
          {canApproveReview && (
            <Button
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              disabled={acting}
              onClick={() => setModal("approve-review")}
            >
              <RotateCcw size={14} className="mr-1" />
              Approve Review
            </Button>
          )}
          {canRejectReview && (
            <Button
              size="sm"
              variant="destructive"
              disabled={acting}
              onClick={() => setModal("reject-review")}
            >
              <XCircle size={14} className="mr-1" />
              Reject Review
            </Button>
          )}
          {canRequestReviewDocs && (
            <Button
              size="sm"
              variant="outline"
              disabled={acting}
              onClick={() => setModal("request-review-docs")}
            >
              <FileSearch size={14} className="mr-1" />
              Request Review Docs
            </Button>
          )}
        </div>
      </div>

      {/* Ruling banner */}
      {app.status === "APPROVED" && app.rulingNo && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/20 dark:border-emerald-800 p-4">
          <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
            Certificate Issued: <span className="font-mono">{app.rulingNo}</span>
            {app.rulingIssuedOn && (
              <span className="ml-2 text-emerald-600 dark:text-emerald-400 font-normal">
                — {format(new Date(app.rulingIssuedOn), "dd MMM yyyy")}
              </span>
            )}
          </p>
          {app.approvedBy && (
            <p className="text-xs text-emerald-600 dark:text-emerald-500 mt-0.5">
              Approved by {app.approvedBy}
            </p>
          )}
        </div>
      )}

      {/* Rejection banner */}
      {app.status === "REJECTED" && (
        <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-800 p-4">
          <p className="text-sm font-medium text-red-800 dark:text-red-300">
            Application Rejected
            {app.rejectedOn && (
              <span className="ml-2 text-red-600 dark:text-red-400 font-normal">
                — {format(new Date(app.rejectedOn), "dd MMM yyyy")}
              </span>
            )}
          </p>
          {app.rejectionCause?.cause && (
            <p className="text-sm text-red-700 dark:text-red-400 mt-1">
              {app.rejectionCause.cause}
            </p>
          )}
        </div>
      )}

      {/* PENDING banner */}
      {app.status === "PENDING" && app.addlDocRemarks && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800 p-4">
          <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
            Additional Documents Requested
            {app.addlDocRequiredOn && (
              <span className="ml-2 text-amber-600 dark:text-amber-400 font-normal">
                — {format(new Date(app.addlDocRequiredOn), "dd MMM yyyy")}
              </span>
            )}
          </p>
          <p className="text-sm text-amber-700 dark:text-amber-400 mt-1">{app.addlDocRemarks}</p>
        </div>
      )}

      {/* HEARING banner */}
      {app.status === "HEARING" && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-950/20 dark:border-blue-800 p-4">
          <p className="text-sm font-medium text-blue-800 dark:text-blue-300">
            Panel Review Scheduled
            {app.hearingRequiredOn && (
              <span className="ml-2 text-blue-600 dark:text-blue-400 font-normal">
                — {format(new Date(app.hearingRequiredOn), "dd MMM yyyy")}
              </span>
            )}
          </p>
          {app.hearingCompletedOn && (
            <p className="text-xs text-blue-600 dark:text-blue-500 mt-0.5">
              Panel review completed {format(new Date(app.hearingCompletedOn), "dd MMM yyyy")}
            </p>
          )}
        </div>
      )}

      {/* REVIEW banner */}
      {["REVIEW", "REVIEW_DOCUMENT_REQUIRED", "REVIEW_DOCUMENT_RECEIVED"].includes(app.status) && (
        <div className="rounded-lg border border-violet-200 bg-violet-50 dark:bg-violet-950/20 dark:border-violet-800 p-4">
          <p className="text-sm font-medium text-violet-800 dark:text-violet-300">
            Review Requested
            {app.reviewSubmittedOn && (
              <span className="ml-2 text-violet-600 dark:text-violet-400 font-normal">
                — {format(new Date(app.reviewSubmittedOn), "dd MMM yyyy")}
              </span>
            )}
          </p>
          {app.reviewCause?.cause && (
            <p className="text-sm text-violet-700 dark:text-violet-400 mt-1">{app.reviewCause.cause}</p>
          )}
          {app.status === "REVIEW_DOCUMENT_REQUIRED" && app.reviewDocRemarks?.remarks && (
            <p className="text-xs text-violet-600 dark:text-violet-500 mt-1">
              Review docs requested: {app.reviewDocRemarks.remarks}
            </p>
          )}
          {app.status === "REVIEW_DOCUMENT_RECEIVED" && (
            <p className="text-xs text-violet-600 dark:text-violet-500 mt-1 font-medium">
              Review documents submitted by submitter
            </p>
          )}
        </div>
      )}

      {/* REVIEW_REJECTED banner */}
      {app.status === "REVIEW_REJECTED" && (
        <div className="rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-800 p-4">
          <p className="text-sm font-medium text-red-800 dark:text-red-300">
            Review Rejected
            {app.reviewDecisionOn && (
              <span className="ml-2 text-red-600 dark:text-red-400 font-normal">
                — {format(new Date(app.reviewDecisionOn), "dd MMM yyyy")}
              </span>
            )}
          </p>
          {app.reviewRejectionCause?.cause && (
            <p className="text-sm text-red-700 dark:text-red-400 mt-1">{app.reviewRejectionCause.cause}</p>
          )}
        </div>
      )}

      {/* Content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-4">
          <Section title="Submitter Information">
            <Row label="Primary Contact" value={app.contactPersonName} />
            <Row label="Designation" value={app.designation} />
            <Row label="Organisation / Institution" value={app.companyName} />
            <Row label="Address" value={app.firmCompanyPersonAddress} />
            <Row label="Mobile" value={app.mobile} />
            <Row label="Telephone" value={app.telephone} />
            <Row label="Fax" value={app.faxNo} />
            <Row label="Organisation ID (OID)" value={app.bin} />
            <Row label="Passport / National ID" value={app.identNo} />
          </Section>

          <Section title="AI System / Model Details">
            <Row label="AI System / Model Name" value={app.productName} />
            <Row label="Version / Build No." value={app.productBrandModelNo} />
            <Row label="Country of Development" value={app.productCountryOfOrigin} />
            <Row label="Developing Organisation / Lab" value={app.productManufacturer} />
            <Row label="Deployment Use Case" value={app.productUsage} />
            <Row label="ISO/IEC Code (Proposed)" value={app.hsCodeProposedByApplicant} />
            <Row label="ISO/IEC Code (Assigned)" value={app.hsCode} />
            <Row label="Review Jurisdiction / Office" value={app.customsStation} />
            <Row label="Deployment Scope" value={app.importExport} />
          </Section>
        </div>

        {/* Activity sidebar */}
        <div>
          <div className="rounded-lg border p-4">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
              Activity
            </h3>
            <ActivityTimeline history={app.history} />
          </div>
        </div>
      </div>

      {/* ── APPROVE MODAL ── */}
      {modal === "approve" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-lg border p-6 w-full max-w-lg space-y-4">
            <h2 className="text-lg font-semibold">Approve Application</h2>
            <p className="text-sm text-muted-foreground">
              Issue a safety certificate for this application. A certificate ID is required.
            </p>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>Certificate ID *</Label>
                <Input
                  placeholder="e.g. RUL-2024-001"
                  value={rulingNo}
                  onChange={(e) => setRulingNo(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>ISO/IEC Code</Label>
                <Input
                  placeholder="e.g. 8471.30.00"
                  value={hsCode}
                  onChange={(e) => setHsCode(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Decision Text</Label>
                <Textarea
                  rows={3}
                  placeholder="Describe the ruling decision..."
                  value={decisionText}
                  onChange={(e) => setDecisionText(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Conditions</Label>
                <Textarea
                  rows={2}
                  placeholder="Any conditions attached to this ruling..."
                  value={conditions}
                  onChange={(e) => setConditions(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button>
              <Button
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                disabled={acting || rulingNo.trim().length < 3}
                onClick={() =>
                  postAction("approve", {
                    rulingNo: rulingNo.trim(),
                    hsCode: hsCode.trim() || undefined,
                    decisionText: decisionText.trim() || undefined,
                    conditions: conditions.trim() || undefined,
                  })
                }
              >
                Confirm Approval
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── REJECT MODAL ── */}
      {modal === "reject" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-lg border p-6 w-full max-w-md space-y-4">
            <h2 className="text-lg font-semibold">Reject Application</h2>
            <p className="text-sm text-muted-foreground">
              Provide a detailed reason for rejection. The applicant will be notified.
            </p>
            <div className="space-y-1.5">
              <Label>Reason * (min 20 characters)</Label>
              <Textarea
                rows={4}
                placeholder="Be specific about why this application is rejected..."
                value={rejectCause}
                onChange={(e) => setRejectCause(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">{rejectCause.length} / 20 minimum</p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button>
              <Button
                variant="destructive"
                disabled={acting || rejectCause.trim().length < 20}
                onClick={() => postAction("reject", { cause: rejectCause.trim() })}
              >
                Confirm Rejection
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── PENDING MODAL ── */}
      {modal === "pending" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-lg border p-6 w-full max-w-md space-y-4">
            <h2 className="text-lg font-semibold">Request Additional Documents</h2>
            <p className="text-sm text-muted-foreground">
              The application will be set to Pending until the applicant submits the requested documents.
            </p>
            <div className="space-y-1.5">
              <Label>Document requirements * (min 10 characters)</Label>
              <Textarea
                rows={4}
                placeholder="Specify what additional documents are required..."
                value={pendingRemarks}
                onChange={(e) => setPendingRemarks(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button>
              <Button
                variant="outline"
                disabled={acting || pendingRemarks.trim().length < 10}
                onClick={() => postAction("pending", { remarks: pendingRemarks.trim() })}
              >
                Send Request
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── SCHEDULE HEARING MODAL ── */}
      {modal === "schedule-hearing" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-lg border p-6 w-full max-w-lg space-y-4">
            <h2 className="text-lg font-semibold">Schedule Expert Panel Review</h2>
            <p className="text-sm text-muted-foreground">
              The submitter will be notified of the panel review details.
            </p>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>Panel Review Date & Time *</Label>
                <Input
                  type="datetime-local"
                  value={hearingDate}
                  onChange={(e) => setHearingDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Venue *</Label>
                <Input
                  placeholder="e.g. ARIR Conference Room, 3rd Floor"
                  value={hearingVenue}
                  onChange={(e) => setHearingVenue(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Note</Label>
                <Textarea
                  rows={3}
                  placeholder="e.g. Any additional instructions for the submitter..."
                  value={hearingNote}
                  onChange={(e) => setHearingNote(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button>
              <Button
                disabled={
                  acting ||
                  !hearingDate ||
                  hearingVenue.trim().length < 3
                }
                onClick={() =>
                  postAction("schedule-hearing", {
                    scheduledDate: new Date(hearingDate).toISOString(),
                    venue: hearingVenue.trim(),
                    note: hearingNote.trim() || undefined,
                  })
                }
              >
                Schedule Panel Review
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── APPROVE REVIEW MODAL ── */}
      {modal === "approve-review" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-lg border p-6 w-full max-w-lg space-y-4">
            <h2 className="text-lg font-semibold">Approve Review</h2>
            <p className="text-sm text-muted-foreground">
              Issue a new certificate for this review. A certificate ID is required.
            </p>
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>New Certificate ID *</Label>
                <Input
                  placeholder="e.g. RUL-2024-002"
                  value={reviewRulingNo}
                  onChange={(e) => setReviewRulingNo(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Decision Text</Label>
                <Textarea
                  rows={3}
                  placeholder="Describe the updated ruling decision..."
                  value={reviewDecisionText}
                  onChange={(e) => setReviewDecisionText(e.target.value)}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button>
              <Button
                className="bg-emerald-600 hover:bg-emerald-700 text-white"
                disabled={acting || reviewRulingNo.trim().length < 3}
                onClick={() =>
                  postAction("approve-review", {
                    rulingNo: reviewRulingNo.trim(),
                    decisionText: reviewDecisionText.trim() || undefined,
                  })
                }
              >
                Confirm Review Approval
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── REJECT REVIEW MODAL ── */}
      {modal === "reject-review" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-lg border p-6 w-full max-w-md space-y-4">
            <h2 className="text-lg font-semibold">Reject Review</h2>
            <p className="text-sm text-muted-foreground">
              Provide a reason for rejecting this review request. The applicant will be notified.
            </p>
            <div className="space-y-1.5">
              <Label>Reason * (min 10 characters)</Label>
              <Textarea
                rows={4}
                placeholder="Explain why the review is being rejected..."
                value={reviewRejectCause}
                onChange={(e) => setReviewRejectCause(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">{reviewRejectCause.length} / 10 minimum</p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button>
              <Button
                variant="destructive"
                disabled={acting || reviewRejectCause.trim().length < 10}
                onClick={() => postAction("reject-review", { cause: reviewRejectCause.trim() })}
              >
                Confirm Rejection
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── REQUEST REVIEW DOCUMENTS MODAL ── */}
      {modal === "request-review-docs" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-background rounded-lg border p-6 w-full max-w-md space-y-4">
            <h2 className="text-lg font-semibold">Request Review Documents</h2>
            <p className="text-sm text-muted-foreground">
              Ask the applicant to submit additional documents for this review.
            </p>
            <div className="space-y-1.5">
              <Label>Required documents * (min 10 characters)</Label>
              <Textarea
                rows={4}
                placeholder="Describe the documents required for the review..."
                value={reviewDocRemarks}
                onChange={(e) => setReviewDocRemarks(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button>
              <Button
                variant="outline"
                disabled={acting || reviewDocRemarks.trim().length < 10}
                onClick={() => postAction("request-review-documents", { remarks: reviewDocRemarks.trim() })}
              >
                Send Request
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
