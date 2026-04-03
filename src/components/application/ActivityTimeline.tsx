import { formatDistanceToNow } from "date-fns";

interface HistoryEntry {
  id: string;
  changeType?: string | null;
  changedBy?: string | null;
  changedOn: string;
  previousData: Record<string, unknown>;
}

interface Props {
  history: HistoryEntry[];
}

function getEventLabel(entry: HistoryEntry): string {
  if (entry.changeType === "status_change") {
    const prev = entry.previousData?.status as string | undefined;
    if (prev) return `Status changed from ${prev}`;
    return "Status updated";
  }
  if (entry.changeType === "draft_update") return "Application updated";
  if (entry.changeType === "created") return "Application created";
  return entry.changeType ?? "Updated";
}

export function ActivityTimeline({ history }: Props) {
  if (!history || history.length === 0) {
    return (
      <p className="text-muted-foreground text-sm py-4">
        No activity history yet.
      </p>
    );
  }

  const sorted = [...history].sort(
    (a, b) => new Date(b.changedOn).getTime() - new Date(a.changedOn).getTime()
  );

  return (
    <ol className="relative border-l border-border ml-3 space-y-0">
      {sorted.map((entry, i) => (
        <li key={entry.id} className="mb-5 ml-5">
          {/* Dot */}
          <span className="absolute -left-1.5 flex size-3 items-center justify-center rounded-full border border-border bg-background">
            <span
              className={[
                "size-1.5 rounded-full",
                i === 0 ? "bg-primary" : "bg-muted-foreground/50",
              ].join(" ")}
            />
          </span>

          <p className="text-sm font-medium leading-none">{getEventLabel(entry)}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {entry.changedBy ?? "System"} ·{" "}
            {formatDistanceToNow(new Date(entry.changedOn), { addSuffix: true })}
          </p>
        </li>
      ))}
    </ol>
  );
}
