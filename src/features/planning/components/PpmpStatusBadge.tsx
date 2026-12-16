import { cn } from "@/lib/utils";
import type { PpmpStatus } from "@/features/planning/types/ppmp";

const statusClassNames: Record<PpmpStatus, string> = {
  Draft: "bg-muted text-muted-foreground",
  Submitted: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  ReturnedForRevision:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  Approved: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  Rejected: "bg-destructive/10 text-destructive",
};

const statusLabels: Record<PpmpStatus, string> = {
  Draft: "Draft",
  Submitted: "Approval in progress",
  ReturnedForRevision: "Returned for revision",
  Approved: "Approved",
  Rejected: "Rejected",
};

type PpmpStatusBadgeProps = {
  status: PpmpStatus;
};

export default function PpmpStatusBadge({ status }: PpmpStatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
        statusClassNames[status],
      )}
    >
      {statusLabels[status]}
    </span>
  );
}
