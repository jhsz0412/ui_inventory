import { cn } from "@/lib/utils";
import { formatFulfillmentStatus } from "@/features/fulfillment/types/fulfillment";

const STATUS_CLASSES: Record<string, string> = {
  Pending: "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  Accepted: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  Preparing: "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  PartiallyPrepared:
    "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  ReadyForRelease:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  PartiallyReleased:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  Released:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  PartiallyReceived:
    "border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-400",
  Completed:
    "border-emerald-600/30 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400",
  OnHold: "border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-400",
  Cancelled: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400",
};

export default function FulfillmentStatusBadge({
  status,
}: {
  status: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        STATUS_CLASSES[status] ??
          "border-border bg-muted text-muted-foreground",
      )}
    >
      {formatFulfillmentStatus(status)}
    </span>
  );
}
