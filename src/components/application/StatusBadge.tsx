const STATUS_MAP: Record<
  string,
  { label: string; className: string }
> = {
  DRAFT: {
    label: "Draft",
    className: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
  },
  SUBMITTED: {
    label: "Submitted",
    className: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  },
  WITHDRAWN: {
    label: "Withdrawn",
    className: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
  },
  REJECTED_A: {
    label: "Rejected (Acceptance)",
    className: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  },
  ACCEPTED: {
    label: "Accepted",
    className: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  },
  DOCUMENT_REQUIRED: {
    label: "Document Required",
    className: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  },
  RECEIVED_DOCUMENTS: {
    label: "Documents Received",
    className: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
  },
  FOR_APPROVAL: {
    label: "For Approval",
    className: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  },
  PENDING: {
    label: "Pending",
    className: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/40 dark:text-yellow-300",
  },
  REJECTED: {
    label: "Rejected",
    className: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  },
  APPROVED: {
    label: "Approved",
    className: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  },
  HEARING: {
    label: "Panel Review",
    className: "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300",
  },
  APPROVED_HEARING: {
    label: "Approved (Post-Hearing)",
    className: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  },
  DOCUMENT_REQUIRED_A: {
    label: "Additional Docs Required",
    className: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
  },
  RECEIVED_DOCUMENTS_A: {
    label: "Additional Docs Received",
    className: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300",
  },
  REVIEW: {
    label: "Under Review",
    className: "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300",
  },
  REVIEW_DOCUMENT_REQUIRED: {
    label: "Review Doc Required",
    className: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
  },
  REVIEW_DOCUMENT_RECEIVED: {
    label: "Review Doc Received",
    className: "bg-teal-100 text-teal-700 dark:bg-teal-900/40 dark:text-teal-300",
  },
};

interface Props {
  status: string;
  size?: "sm" | "default";
}

export function StatusBadge({ status, size = "default" }: Props) {
  const entry = STATUS_MAP[status] ?? {
    label: status,
    className: "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400",
  };

  return (
    <span
      className={[
        "inline-flex items-center rounded-full font-medium whitespace-nowrap",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-2.5 py-1 text-xs",
        entry.className,
      ].join(" ")}
    >
      {entry.label}
    </span>
  );
}

export function getStatusLabel(status: string): string {
  return STATUS_MAP[status]?.label ?? status;
}
