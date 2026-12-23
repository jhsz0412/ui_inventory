import { useState } from "react";
import { ArrowLeft, ArrowUpRight, Search } from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import RequisitionHistoryEvents from "@/features/requisitions/components/RequisitionHistoryEvents";
import RequisitionStatusBadge from "@/features/requisitions/components/RequisitionStatusBadge";
import {
  RequisitionAdvancedFilters, RequisitionPagination, RequisitionResultState, RequisitionWorkspaceHeader,
} from "@/features/requisitions/components/RequisitionWorkspace";
import { useRequisitionHistory } from "@/features/requisitions/hooks/use-requisition-history";
import { defaultHistoryFilters, type HistoryFilters } from "@/features/requisitions/types/requisition-history";
import { trackingLabel } from "@/features/requisitions/types/requisition-tracking";

const controlClassName = "mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm";
const statuses = ["Draft", "Submitted", "Approved", "Returned", "Rejected", "Cancelled", "FulfillmentInProgress", "Fulfilled"];

export default function RequisitionHistoryPage() {
  const { requisitionId } = useParams();
  return <HistoryView key={requisitionId ?? "all"} id={requisitionId} />;
}

function HistoryView({ id }: { id?: string }) {
  const [filters, setFilters] = useState(defaultHistoryFilters);
  const [draft, setDraft] = useState(defaultHistoryFilters);
  const query = useRequisitionHistory(filters, id);
  const history = query.data?.history;
  const summary = query.data?.requisition;
  const total = history?.totalCount ?? 0;
  const pages = Math.max(1, Math.ceil(total / filters.pageSize));
  const advancedCount = [filters.creatorId, filters.status, filters.fiscalYearId, filters.pageSize !== defaultHistoryFilters.pageSize].filter(Boolean).length;
  const refresh = () => void query.refetch();

  function update<K extends keyof HistoryFilters>(key: K, value: HistoryFilters[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  return (
    <section className="space-y-5">
      <RequisitionWorkspaceHeader
        title="Requisition History & Audit"
        description="Review recorded changes, people, and references, with the latest events first."
        onRefresh={refresh}
        isFetching={query.isFetching}
        actions={id && (
          <Link className={buttonVariants({ variant: "outline", className: "h-10 px-4" })} to="/requisitions/history">
            <ArrowLeft className="size-4" aria-hidden="true" /> All history
          </Link>
        )}
      />

      {summary && !query.isError && (
        <section aria-label="Requisition summary" className="space-y-2 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-semibold">{summary.requisitionNumber}</h2>
            <RequisitionStatusBadge status={summary.status} />
          </div>
          <p className="text-sm">
            Creator: {summary.creator ?? "Not recorded"} · Department: {summary.department ?? "Not recorded"} · Fiscal year: {summary.fiscalYear ?? "Not recorded"}
          </p>
          <p className="text-sm text-muted-foreground">{summary.purpose}</p>
          <p className="text-xs text-muted-foreground">The summary shows the current record. Events show status at the recorded time.</p>
        </section>
      )}

      <form
        className="space-y-3 rounded-xl border border-border bg-card p-4"
        onSubmit={(event) => {
          event.preventDefault();
          setFilters({ ...draft, search: draft.search.trim(), page: 1 });
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="text-sm font-medium">
            Search requisition number
            <span className="relative mt-1 block">
              <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" aria-hidden="true" />
              <Input type="search" className="h-10 pl-9" value={draft.search} maxLength={200}
                placeholder="e.g. REQ-2026-001" onChange={(event) => update("search", event.target.value)} />
            </span>
          </label>
          <label className="text-sm font-medium">Action
            <select className={controlClassName} value={draft.action} onChange={(event) => update("action", event.target.value)}>
              <option value="">All actions</option>
              {draft.action && !history?.actions.includes(draft.action) && <option value={draft.action}>{trackingLabel(draft.action)}</option>}
              {history?.actions.map((action) => <option key={action} value={action}>{trackingLabel(action)}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">From date (UTC)
            <input type="date" className={controlClassName} value={draft.fromDate} max={draft.toDate || undefined}
              onChange={(event) => update("fromDate", event.target.value)} />
          </label>
          <label className="text-sm font-medium">To date (UTC)
            <input type="date" className={controlClassName} value={draft.toDate} min={draft.fromDate || undefined}
              onChange={(event) => update("toDate", event.target.value)} />
          </label>
        </div>
        <RequisitionAdvancedFilters count={advancedCount}>
          <label className="text-sm font-medium">Creator
            <select className={controlClassName} value={draft.creatorId} onChange={(event) => update("creatorId", event.target.value)}>
              <option value="">All creators</option>
              {history?.creators.map((creator) => <option key={creator.id} value={creator.id}>{creator.label}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">Current requisition status
            <select className={controlClassName} value={draft.status} onChange={(event) => update("status", event.target.value)}>
              <option value="">All statuses</option>
              {statuses.map((status) => <option key={status} value={status}>{trackingLabel(status)}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">Fiscal year
            <select className={controlClassName} value={draft.fiscalYearId} onChange={(event) => update("fiscalYearId", event.target.value)}>
              <option value="">All fiscal years</option>
              {history?.fiscalYears.map((year) => <option key={year.id} value={year.id}>{year.label}</option>)}
            </select>
          </label>
          <label className="text-sm font-medium">Page size
            <select className={controlClassName} value={draft.pageSize} onChange={(event) => update("pageSize", Number(event.target.value))}>
              {[10, 25, 50, 100].map((size) => <option key={size} value={size}>{size}</option>)}
            </select>
          </label>
        </RequisitionAdvancedFilters>
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Apply filters</Button>
          <Button type="button" variant="outline" onClick={() => { setDraft(defaultHistoryFilters); setFilters(defaultHistoryFilters); }}>
            Clear filters
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">Dates filter event timestamps in UTC. Older records may have incomplete audit history.</p>
      </form>

      {query.isPending || query.isError || !history?.items.length ? (
        <div className="rounded-xl border border-border bg-card">
          {query.isPending ? (
            <RequisitionResultState loading message="Loading requisition history..." />
          ) : query.isError ? (
            <RequisitionResultState message={getApiErrorMessage(query.error, "Unable to load requisition history.")} onRetry={refresh} />
          ) : <RequisitionResultState message="No matching history in your access scope." />}
        </div>
      ) : (
        <>
          {!id && history.requisitions.length > 0 && (
            <details className="rounded-xl border border-border bg-card">
              <summary className="cursor-pointer px-4 py-3 font-medium">
                Requisitions on this page ({history.requisitions.length})
              </summary>
              <section aria-label="Requisition summaries" className="grid gap-2 border-t border-border p-4 sm:grid-cols-2 xl:grid-cols-3">
                {history.requisitions.map((row) => (
                  <div key={row.id} className="space-y-1 rounded-lg border border-border p-3 text-sm">
                    <Link className="inline-flex items-center gap-1 font-medium text-primary hover:underline" to={`/requisitions/history/${row.id}`}>
                      {row.requisitionNumber}<ArrowUpRight className="size-3.5" aria-hidden="true" />
                    </Link>
                    <p className="text-muted-foreground">{row.creator ?? "Unknown creator"} · {row.department ?? "Unknown department"}</p>
                    <RequisitionStatusBadge status={row.status} />
                  </div>
                ))}
              </section>
            </details>
          )}
          <RequisitionHistoryEvents events={history.items} />
        </>
      )}

      {!query.isPending && !query.isError && (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <RequisitionPagination label="History pagination" page={filters.page} pages={pages} total={total} unit="events"
            fetching={query.isFetching} onPageChange={(page) => setFilters((current) => ({ ...current, page }))} />
        </div>
      )}
    </section>
  );
}
