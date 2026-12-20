import { cn } from "@/lib/utils";
import type { ApprovalStepStatus } from "@/features/approvals/types/approval";

const statusClassNames: Record<ApprovalStepStatus, string> = {
  1: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  2: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  3: "bg-destructive/10 text-destructive",
  4: "bg-muted text-muted-foreground",
  5: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
};

const statusLabels: Record<ApprovalStepStatus, string> = {
  1: "Pending",
  2: "Approved",
  3: "Rejected",
  4: "Skipped",
  5: "Returned",
};

type ApprovalStepStatusBadgeProps = {
  status: ApprovalStepStatus;
  isCurrent?: boolean;
  isRemaining?: boolean;
};

export default function ApprovalStepStatusBadge({
  status,
  isCurrent = false,
  isRemaining = false,
}: ApprovalStepStatusBadgeProps) {
  const label = isRemaining
    ? "Remaining"
    : isCurrent && status === 1
      ? "Pending decision"
      : statusLabels[status];

  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
        isRemaining ? "bg-muted text-muted-foreground" : statusClassNames[status],
      )}
    >
      {label}
    </span>
  );
}
