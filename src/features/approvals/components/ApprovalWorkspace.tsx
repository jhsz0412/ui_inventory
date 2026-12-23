import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { RefreshCw } from "lucide-react";

import { getApprovalTypeLabel } from "@/features/approvals/utils/approval-utils";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ApprovalWorkspaceHeader({
  title,
  description,
  actions,
  onRefresh,
  isFetching,
  refreshDisabled = false,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
  onRefresh: () => void;
  isFetching: boolean;
  refreshDisabled?: boolean;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-sm font-medium text-primary">APPROVALS</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          {description}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {actions}
        <Button
          type="button"
          variant="outline"
          onClick={onRefresh}
          disabled={isFetching || refreshDisabled}
          className="h-10 px-4"
        >
          <RefreshCw
            className={cn("size-4", isFetching && "animate-spin")}
            aria-hidden="true"
          />
          {isFetching ? "Refreshing..." : "Refresh"}
        </Button>
      </div>
    </header>
  );
}

export function ApprovalSummaryCard({
  label,
  value,
  hint,
  icon: Icon,
  valueClassName,
}: {
  label: string;
  value: number | string;
  hint: string;
  icon: LucideIcon;
  valueClassName?: string;
}) {
  return (
    <article className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <Icon
          className="size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
      </div>
      <p
        className={cn(
          "mt-2 text-2xl font-semibold tracking-tight tabular-nums",
          valueClassName,
        )}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </article>
  );
}

const typeClassNames: Record<number, string> = {
  1: "border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  2: "border-violet-500/20 bg-violet-500/10 text-violet-700 dark:text-violet-400",
};

export function ApprovalTypeBadge({ approvalType }: { approvalType: number }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
        typeClassNames[approvalType] ??
          "border-border bg-muted/50 text-muted-foreground",
      )}
    >
      {getApprovalTypeLabel(approvalType)}
    </span>
  );
}
