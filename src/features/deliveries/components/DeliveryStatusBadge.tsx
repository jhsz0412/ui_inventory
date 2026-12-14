import type { DeliveryStatus } from "@/features/deliveries/types/delivery";
import { cn } from "@/lib/utils";

const statusClassNames: Record<DeliveryStatus, string> = {
  1: "bg-muted text-muted-foreground",
  2: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  3: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  4: "bg-destructive/10 text-destructive",
};

const statusLabels: Record<DeliveryStatus, string> = {
  1: "Preparing",
  2: "Ready for dispatch",
  3: "Dispatched",
  4: "Cancelled",
};

function getDeliveryStatusLabel(status: DeliveryStatus) {
  return statusLabels[status] ?? `Status ${status}`;
}

export default function DeliveryStatusBadge({
  status,
}: {
  status: DeliveryStatus;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
        statusClassNames[status],
      )}
    >
      {getDeliveryStatusLabel(status)}
    </span>
  );
}
