"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/AuthProvider";
import { StatusBadge } from "@/components/application/StatusBadge";
import { ActivityTimeline } from "@/components/application/ActivityTimeline";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { format } from "date-fns";
import { ArrowLeft, CheckCircle, XCircle, FileText, Send } from "lucide-react";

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
  acceptedOn?: string | null;
  addDocRemarks?: string | null;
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

export default function ReceiverApplicationDetailPage({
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

  // Modal state
  const [modal, setModal] = useState<"reject" | "request-docs" | null>(null);
  const [modalInput, setModalInput] = useState("");

  const isStaff = ["R001", "R002", "R003"].includes(session?.roleCode ?? "");
  const canAccept = isStaff && app?.status === "Submitted";
  const canRejectSubmission = isStaff && app?.status === "Submitted";
  const canRequestDocs = isStaff && ["ACCEPTED", "RECEIVED_DOCUMENTS"].includes(app?.status ?? "");
  const canSendForApproval = isStaff && ["ACCEPTED", "RECEIVED_DOCUMENTS"].includes(app?.status ?? "");

  useEffect(() => {
    if (session && !isStaff) {
      router.replace("/dashboard");
    }
  }, [session, isStaff, router]);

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
        router.push("/dashboard/receiver");
      }
      setLoading(false);
    }
    fetchApp();
  }, [id, router]);

  async function postAction(
    action: string,
    body: Record<string, string> = {},
    onSuccess: (newStatus: string) => void
  ) {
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
        setApp((prev) => (prev ? { ...prev, status: json.data?.status ?? prev.status } : prev));
        onSuccess(json.data?.status ?? "");
        setModal(null);
        setModalInput("");
        // Refetch to get updated status
        const r2 = await fetch(`/api/v1/applications/${id}`, {
          headers: { Authorization: `Bearer ${getToken()}` },
        });
        if (r2.ok) setApp((await r2.json()).data);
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
      <div className="flex items-start justify-between">
        <div>
          <button
            onClick={() => router.push("/dashboard/receiver")}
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
          {app.submittedOn && (
            <p className="text-sm text-muted-foreground mt-1">
              Submitted {format(new Date(app.submittedOn), "dd MMM yyyy, hh:mm a")}
            </p>
          )}
        </div>

        {/* Action buttons */}
        <div className="flex gap-2 flex-wrap justify-end">
          {canAccept && (
            <Button
              size="sm"
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              disabled={acting}
              onClick={() => postAction("accept", {}, () => {})}
            >
              <CheckCircle size={14} className="mr-1" />
              Accept
            </Button>
          )}
          {canRejectSubmission && (
            <Button
              size="sm"
              variant="destructive"
              disabled={acting}
              onClick={() => { setModal("reject"); setModalInput(""); }}
            >
              <XCircle size={14} className="mr-1" />
              Reject
            </Button>
          )}
          {canRequestDocs && (
            <Button
              size="sm"
              variant="outline"
              disabled={acting}
              onClick={() => { setModal("request-docs"); setModalInput(""); }}
            >
              <FileText size={14} className="mr-1" />
              Request Documents
            </Button>
          )}
          {canSendForApproval && (
            <Button
              size="sm"
              disabled={acting}
              onClick={() => {
                if (confirm("Send this application to the Approver queue?")) {
                  postAction("send-for-approval", {}, () => {});
                }
              }}
            >
              <Send size={14} className="mr-1" />
              Send for Approval
            </Button>
          )}
        </div>
      </div>

      {/* Content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-4">
          <Section title="Submitter Information">
            <Row label="Contact Person" value={app.contactPersonName} />
            <Row label="Designation" value={app.designation} />
            <Row label="Company / Firm" value={app.companyName} />
            <Row label="Address" value={app.firmCompanyPersonAddress} />
            <Row label="Mobile" value={app.mobile} />
            <Row label="Telephone" value={app.telephone} />
            <Row label="Fax" value={app.faxNo} />
            <Row label="BIN" value={app.bin} />
            <Row label="Ident No" value={app.identNo} />
          </Section>

          <Section title="AI System / Model Details">
            <Row label="AI System / Model Name" value={app.productName} />
            <Row label="Brand / Model" value={app.productBrandModelNo} />
            <Row label="Country of Origin" value={app.productCountryOfOrigin} />
            <Row label="Developing Organisation / Lab" value={app.productManufacturer} />
            <Row label="Usage" value={app.productUsage} />
            <Row label="ISO/IEC Code (Proposed)" value={app.hsCodeProposedByApplicant} />
            <Row label="ISO/IEC Code (Assigned)" value={app.hsCode} />
            <Row label="Review Jurisdiction / Office" value={app.customsStation} />
            <Row label="Deployment Scope" value={app.importExport} />
          </Section>

          {app.addDocRemarks && (
            <Section title="Document Request Remarks">
              <p className="text-sm">{app.addDocRemarks}</p>
            </Section>
          )}
        </div>

        {/* Activity sidebar */}
        <div className="space-y-4">
          <div className="rounded-lg border p-4">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
              Activity
            </h3>
            <ActivityTimeline history={app.history} />
          </div>
        </div>
      </div>

      {/* Reject modal */}
      {modal === "reject" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background rounded-lg border p-6 w-full max-w-md space-y-4">
            <h2 className="text-lg font-semibold">Reject Application</h2>
            <p className="text-sm text-muted-foreground">
              Provide a reason for rejecting this application. The applicant will be notified.
            </p>
            <div className="space-y-1.5">
              <Label>Reason *</Label>
              <Textarea
                rows={4}
                placeholder="Minimum 10 characters…"
                value={modalInput}
                onChange={(e) => setModalInput(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button>
              <Button
                variant="destructive"
                disabled={acting || modalInput.trim().length < 10}
                onClick={() => postAction("reject-submission", { reason: modalInput.trim() }, () => {})}
              >
                Confirm Rejection
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Request documents modal */}
      {modal === "request-docs" && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-background rounded-lg border p-6 w-full max-w-md space-y-4">
            <h2 className="text-lg font-semibold">Request Additional Documents</h2>
            <p className="text-sm text-muted-foreground">
              Describe what documents the applicant needs to provide.
            </p>
            <div className="space-y-1.5">
              <Label>Document requirements *</Label>
              <Textarea
                rows={4}
                placeholder="Minimum 10 characters…"
                value={modalInput}
                onChange={(e) => setModalInput(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setModal(null)}>Cancel</Button>
              <Button
                disabled={acting || modalInput.trim().length < 10}
                onClick={() =>
                  postAction("request-documents", { remarks: modalInput.trim() }, () => {})
                }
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
