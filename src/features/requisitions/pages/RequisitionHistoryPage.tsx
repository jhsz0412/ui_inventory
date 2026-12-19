import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import RequisitionStatusBadge from "@/features/requisitions/components/RequisitionStatusBadge";
import RequisitionHistoryEvents from "@/features/requisitions/components/RequisitionHistoryEvents";
import { useRequisitionHistory } from "@/features/requisitions/hooks/use-requisition-history";
import { defaultHistoryFilters } from "@/features/requisitions/types/requisition-history";
import { trackingLabel } from "@/features/requisitions/types/requisition-tracking";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";

const controlClassName = "mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm";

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
  const pages = Math.max(1, Math.ceil((history?.totalCount ?? 0) / filters.pageSize));
  return <section className="space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-2xl font-semibold">Requisition History &amp; Audit</h1>
        <p className="mt-1 text-sm text-muted-foreground">Read-only accountability records. Events appear newest first.</p></div>
      <nav aria-label="Requisition pages" className="flex flex-wrap items-center gap-4 text-sm">
        <Link className="text-primary hover:underline" to="/requisitions/overview">Overview</Link>
        <Link className="text-primary hover:underline" to="/requisitions">Department Requisitions</Link>
        <Link className="text-primary hover:underline" to="/requisitions/tracking">Tracking</Link>
        {id && <Link className="text-primary hover:underline" to="/requisitions/history">All history</Link>}
        <Button variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>{query.isFetching ? "Refreshing..." : "Refresh"}</Button>
      </nav>
    </header>
    {summary && !query.isError && <section aria-label="Requisition summary" className="space-y-2 rounded-xl border border-border bg-card p-5">
      <h2 className="font-semibold">{summary.requisitionNumber}</h2><RequisitionStatusBadge status={summary.status} />
      <p className="text-sm">Creator: {summary.creator ?? "Not recorded"} · Department: {summary.department ?? "Not recorded"} · Fiscal year: {summary.fiscalYear ?? "Not recorded"}</p>
      <p className="text-sm text-muted-foreground">{summary.purpose}</p><p className="text-xs text-muted-foreground">Summary reflects the current requisition record; event status changes reflect their recorded timestamps.</p>
    </section>}
    <form className="space-y-4 rounded-xl border border-border bg-card p-4" onSubmit={event => { event.preventDefault(); setFilters({ ...draft, search: draft.search.trim(), page: 1 }); }}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <label className="text-sm">Search requisition number<input className={controlClassName} value={draft.search} maxLength={200} onChange={event => setDraft({ ...draft, search: event.target.value })} /></label>
        <label className="text-sm">Creator<select className={controlClassName} value={draft.creatorId} onChange={event => setDraft({ ...draft, creatorId: event.target.value })}>
          <option value="">All creators</option>{history?.creators.map(creator => <option key={creator.id} value={creator.id}>{creator.label}</option>)}
        </select></label>
        <label className="text-sm">Current requisition status<select className={controlClassName} value={draft.status} onChange={event => setDraft({ ...draft, status: event.target.value })}>
          <option value="">All statuses</option>{["Draft", "Submitted", "Approved", "Rejected", "Cancelled", "FulfillmentInProgress", "Fulfilled"].map(status => <option key={status} value={status}>{trackingLabel(status)}</option>)}
        </select></label>
        <label className="text-sm">Action<select className={controlClassName} value={draft.action} onChange={event => setDraft({ ...draft, action: event.target.value })}>
          <option value="">All actions</option>{draft.action && !history?.actions.includes(draft.action) && <option value={draft.action}>{trackingLabel(draft.action)}</option>}{history?.actions.map(action => <option key={action} value={action}>{trackingLabel(action)}</option>)}
        </select></label>
        <label className="text-sm">Fiscal year<select className={controlClassName} value={draft.fiscalYearId} onChange={event => setDraft({ ...draft, fiscalYearId: event.target.value })}>
          <option value="">All fiscal years</option>{history?.fiscalYears.map(year => <option key={year.id} value={year.id}>{year.label}</option>)}
        </select></label>
        <label className="text-sm">From date (UTC)<input type="date" className={controlClassName} value={draft.fromDate} max={draft.toDate || undefined} onChange={event => setDraft({ ...draft, fromDate: event.target.value })} /></label>
        <label className="text-sm">To date (UTC)<input type="date" className={controlClassName} value={draft.toDate} min={draft.fromDate || undefined} onChange={event => setDraft({ ...draft, toDate: event.target.value })} /></label>
        <label className="text-sm">Page size<select className={controlClassName} value={draft.pageSize} onChange={event => setDraft({ ...draft, pageSize: Number(event.target.value) })}>
          {[10, 25, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}
        </select></label>
      </div>
      <div className="flex flex-wrap gap-3"><Button type="submit">Apply filters</Button><Button type="button" variant="outline" onClick={() => { setDraft(defaultHistoryFilters); setFilters(defaultHistoryFilters); }}>Clear filters</Button></div>
      <p className="text-xs text-muted-foreground">Dates filter event timestamps in UTC. Missing actors, status changes or remarks are shown only when recorded. Older records may have incomplete audit history.</p>
    </form>
    {query.isPending ? <p role="status">Loading requisition history...</p> : query.isError ? <div role="alert" className="space-y-3">
      <p>{getApiErrorMessage(query.error, "Unable to load requisition history.")}</p><Button onClick={() => void query.refetch()}>Retry</Button>
    </div> : !history?.items.length ? <p>No matching history in your access scope.</p> : <>
      {!id && <section aria-label="Requisition summaries" className="flex flex-wrap gap-4">
        {history.requisitions.map(row => <div key={row.id} className="space-y-1 rounded-lg border border-border p-3 text-sm">
          <Link className="font-medium text-primary hover:underline" to={`/requisitions/history/${row.id}`}>{row.requisitionNumber}</Link>
          <p>{row.creator ?? "Unknown creator"} · {row.department ?? "Unknown department"}</p><RequisitionStatusBadge status={row.status} />
        </div>)}
      </section>}
      <RequisitionHistoryEvents events={history.items} />
    </>}
    {!query.isPending && !query.isError && <nav aria-label="History pagination" className="flex items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">Page {filters.page} of {pages} · {history?.totalCount ?? 0} events</p>
      <div className="flex gap-2"><Button variant="outline" disabled={filters.page <= 1 || query.isFetching} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Previous</Button>
        <Button variant="outline" disabled={filters.page >= pages || query.isFetching} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Next</Button></div>
    </nav>}
  </section>;
}
