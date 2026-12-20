import { cn } from "@/lib/utils";
import type { RequisitionStatus } from "@/features/requisitions/types/requisition";

const statusClassNames: Record<RequisitionStatus, string> = {
  Draft: "bg-muted text-muted-foreground",
  Submitted: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  Approved: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  Returned: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  Rejected: "bg-destructive/10 text-destructive",
  Cancelled: "bg-muted text-muted-foreground",
  Fulfilled: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  FulfillmentInProgress:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400",
};

const statusLabels: Record<RequisitionStatus, string> = {
  Draft: "Draft",
  Submitted: "Approval in progress",
  Approved: "Approved",
  Returned: "Returned for revision",
  Rejected: "Rejected",
  Cancelled: "Cancelled",
  Fulfilled: "Fulfilled",
  FulfillmentInProgress: "Fulfillment in progress",
};

export default function RequisitionStatusBadge({
  status,
}: {
  status: RequisitionStatus;
}) {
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
