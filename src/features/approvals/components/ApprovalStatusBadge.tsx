import { cn } from "@/lib/utils";
import { getApprovalStatusLabel } from "@/features/approvals/utils/approval-utils";

const statusClassNames: Record<string, string> = {
  PendingApproval: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  Completed: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  Rejected: "bg-destructive/10 text-destructive",
};

type ApprovalStatusBadgeProps = {
  status: string;
};

export default function ApprovalStatusBadge({
  status,
}: ApprovalStatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
        statusClassNames[status] ?? "bg-muted text-muted-foreground",
      )}
    >
      {getApprovalStatusLabel(status)}
    </span>
  );
}
