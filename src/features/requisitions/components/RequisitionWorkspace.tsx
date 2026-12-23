import type { ReactNode } from "react";
import { Activity, ChevronDown, ClipboardList, History, LayoutDashboard, LoaderCircle, RefreshCw, SlidersHorizontal } from "lucide-react";
import { NavLink } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const views = [
  { to: "/requisitions/overview", label: "Overview", icon: LayoutDashboard },
  { to: "/requisitions", label: "Requisitions", icon: ClipboardList },
  { to: "/requisitions/tracking", label: "Tracking", icon: Activity },
  { to: "/requisitions/history", label: "History", icon: History },
] as const;

export function RequisitionWorkspaceHeader({
  title, description, actions, onRefresh, isFetching,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
  onRefresh: () => void;
  isFetching: boolean;
}) {
  return (
    <header className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">REQUISITIONS</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">{title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          <Button type="button" variant="outline" onClick={onRefresh} disabled={isFetching} className="h-10 px-4">
            <RefreshCw className={cn("size-4", isFetching && "animate-spin")} aria-hidden="true" />
            {isFetching ? "Refreshing..." : "Refresh"}
          </Button>
        </div>
      </div>
      <nav aria-label="Requisitions workspace" className="flex w-fit flex-wrap gap-1 rounded-lg border border-border bg-muted/40 p-1">
        {views.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/requisitions"}
            className={({ isActive }) => cn(
              "inline-flex min-h-9 items-center gap-2 rounded-md border border-transparent px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              isActive ? "border-border bg-card text-foreground shadow-sm" : "text-muted-foreground hover:bg-card/70 hover:text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}

export function RequisitionAdvancedFilters({ children, count = 0 }: { children: ReactNode; count?: number }) {
  return (
    <details
      className="group rounded-lg border border-border bg-muted/20"
      onInvalidCapture={(event) => { event.currentTarget.open = true; }}
    >
      <summary className="flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-lg px-3 text-sm font-medium focus-visible:outline focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
        <SlidersHorizontal className="size-4 text-muted-foreground" aria-hidden="true" />
        Advanced filters
        {count > 0 && (
          <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">{count} applied</span>
        )}
        <ChevronDown className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="grid gap-3 border-t border-border p-3 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </details>
  );
}

export function RequisitionResultState({
  message, loading = false, onRetry,
}: {
  message: string;
  loading?: boolean;
  onRetry?: () => void;
}) {
  return (
    <div
      role={loading ? "status" : onRetry ? "alert" : undefined}
      className="flex flex-col items-center gap-3 px-5 py-12 text-center text-sm text-muted-foreground"
    >
      {loading
        ? <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
        : <ClipboardList className="size-5" aria-hidden="true" />}
      <p>{message}</p>
      {onRetry && <Button type="button" variant="outline" onClick={onRetry}>Retry</Button>}
    </div>
  );
}

export function RequisitionPagination({
  label, page, pages, total, unit = "results", fetching, onPageChange,
}: {
  label: string;
  page: number;
  pages: number;
  total: number;
  unit?: string;
  fetching: boolean;
  onPageChange: (page: number) => void;
}) {
  return (
    <nav aria-label={label} className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
      <p className="text-sm text-muted-foreground">Page {page} of {pages} · {total} {unit}</p>
      <div className="flex gap-2">
        <Button type="button" variant="outline" disabled={page <= 1 || fetching} onClick={() => onPageChange(page - 1)}>Previous</Button>
        <Button type="button" variant="outline" disabled={page >= pages || fetching} onClick={() => onPageChange(page + 1)}>Next</Button>
      </div>
    </nav>
  );
}
