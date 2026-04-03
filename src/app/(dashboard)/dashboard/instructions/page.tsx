"use client";

import { BookOpen, FileText, ClipboardList, AlertCircle, Clock, CheckCircle2 } from "lucide-react";

const STEPS = [
  {
    step: "1",
    title: "Create Your Submission",
    body: 'Go to "My Submissions" and click "New Submission". Fill in your AI system details including product name, company, HS code, and import/export type.',
    icon: FileText,
    color: "bg-blue-100 text-blue-700",
  },
  {
    step: "2",
    title: "Upload Required Documents",
    body: "Attach all required supporting documents: technical specifications, safety test reports, compliance declarations, and any relevant certificates.",
    icon: ClipboardList,
    color: "bg-purple-100 text-purple-700",
  },
  {
    step: "3",
    title: "Submit for Review",
    body: "Once all information is complete, submit your application. A receiver officer will verify completeness and accept it into the review queue.",
    icon: Clock,
    color: "bg-orange-100 text-orange-700",
  },
  {
    step: "4",
    title: "Document Verification",
    body: "If additional documents are requested, you will be notified. Upload the requested items through the application detail page to resume processing.",
    icon: AlertCircle,
    color: "bg-yellow-100 text-yellow-700",
  },
  {
    step: "5",
    title: "Approval Decision",
    body: "The certification authority panel will review your submission and issue a decision. You will receive a notification when your certificate is ready.",
    icon: CheckCircle2,
    color: "bg-green-100 text-green-700",
  },
];

const FAQS = [
  {
    q: "How long does the certification process take?",
    a: "Standard applications are processed within 15 business days from the date of acceptance. Complex cases may require additional time.",
  },
  {
    q: "What documents are required?",
    a: "Technical specification sheets, safety evaluation reports, testing certificates, company registration documents, and a signed compliance declaration.",
  },
  {
    q: "Can I withdraw a submitted application?",
    a: "Yes. Applications in DRAFT or SUBMITTED status can be withdrawn. Once accepted, contact the authority office directly.",
  },
  {
    q: "How do I check my application status?",
    a: 'Visit "My Submissions" at any time to see the current status of all your applications.',
  },
  {
    q: "What does each status mean?",
    a: "DRAFT – not yet submitted. SUBMITTED – awaiting receiver review. ACCEPTED – in processing. FOR APPROVAL – under evaluator review. APPROVED – certificate issued. REJECTED – not approved.",
  },
];

export default function InstructionsPage() {
  return (
    <div className="max-w-3xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
            <BookOpen size={20} />
          </div>
          <h1 className="text-2xl font-semibold">Applicant Guide</h1>
        </div>
        <p className="text-muted-foreground">
          How to apply for an AI Safety Certification through the NEXUS portal.
        </p>
      </div>

      {/* Steps */}
      <section className="mb-10">
        <h2 className="text-lg font-semibold mb-4">Application Process</h2>
        <div className="space-y-4">
          {STEPS.map(({ step, title, body, icon: Icon, color }) => (
            <div key={step} className="flex gap-4 rounded-lg border bg-card p-4">
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${color}`}>
                <Icon size={18} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">Step {step}</p>
                <h3 className="font-semibold text-sm mb-1">{title}</h3>
                <p className="text-sm text-muted-foreground">{body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section>
        <h2 className="text-lg font-semibold mb-4">Frequently Asked Questions</h2>
        <div className="space-y-3">
          {FAQS.map(({ q, a }) => (
            <div key={q} className="rounded-lg border bg-card p-4">
              <p className="font-medium text-sm mb-1">{q}</p>
              <p className="text-sm text-muted-foreground">{a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Contact */}
      <section className="mt-8 rounded-lg border bg-muted/40 p-5">
        <h2 className="font-semibold mb-1">Need More Help?</h2>
        <p className="text-sm text-muted-foreground">
          Contact the NEXUS support team at{" "}
          <span className="font-medium text-foreground">support@nexus.gov</span> or call the
          helpdesk during office hours (Mon–Fri, 8:00 AM – 5:00 PM).
        </p>
      </section>
    </div>
  );
}
