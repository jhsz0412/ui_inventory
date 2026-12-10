import { cn } from "@/lib/utils";
import type { FiscalYearStatus } from "@/features/planning/types/fiscal-year";

type FiscalYearStatusBadgeProps = {
  status: FiscalYearStatus;
};

export default function FiscalYearStatusBadge({
  status,
}: FiscalYearStatusBadgeProps) {
  const isOpen = status === "Open";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        isOpen
          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          : "bg-muted text-muted-foreground",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          isOpen ? "bg-emerald-600" : "bg-muted-foreground",
        )}
        aria-hidden="true"
      />
      {status}
    </span>
  );
}
