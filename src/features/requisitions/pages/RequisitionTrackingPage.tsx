import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import RequisitionStatusBadge from "@/features/requisitions/components/RequisitionStatusBadge";
import RequisitionTrackingQuantities from "@/features/requisitions/components/RequisitionTrackingQuantities";
import { useRequisitionTracking } from "@/features/requisitions/hooks/use-requisition-tracking";
import { defaultTrackingFilters, trackingLabel, trackingStages } from "@/features/requisitions/types/requisition-tracking";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";

const controlClassName = "mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm";

export default function RequisitionTrackingPage() {
  const [filters, setFilters] = useState(defaultTrackingFilters);
  const [draft, setDraft] = useState(defaultTrackingFilters);
  const query = useRequisitionTracking(filters);
  const data = query.data;
  const pages = Math.max(1, Math.ceil((data?.totalCount ?? 0) / filters.pageSize));
  return <section className="space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-2xl font-semibold">Requisition Tracking</h1>
        <p className="mt-1 text-sm text-muted-foreground">Read-only progress for requisitions in your authorized scope.</p></div>
      <div className="flex flex-wrap items-center gap-4 text-sm">
        <Link className="text-primary hover:underline" to="/requisitions/history">History &amp; Audit</Link>
        <Link className="text-primary hover:underline" to="/requisitions/overview">Overview</Link>
        <Link className="text-primary hover:underline" to="/requisitions">Department Requisitions</Link>
        <Button variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>{query.isFetching ? "Refreshing..." : "Refresh"}</Button>
      </div>
    </header>
    <form className="space-y-4 rounded-xl border border-border bg-card p-4" onSubmit={event => {
      event.preventDefault(); setFilters({ ...draft, search: draft.search.trim(), page: 1 });
    }}>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <label className="text-sm">Search requisition number<input className={controlClassName} maxLength={200} value={draft.search} onChange={event => setDraft({ ...draft, search: event.target.value })} /></label>
        <label className="text-sm">Status<select className={controlClassName} value={draft.status} onChange={event => setDraft({ ...draft, status: event.target.value })}>
          <option value="">All statuses</option>{["Draft", "Submitted", "Approved", "Rejected", "Cancelled", "FulfillmentInProgress", "Fulfilled"].map(status => <option key={status} value={status}>{trackingLabel(status)}</option>)}
        </select></label>
        <label className="text-sm">Progress<select className={controlClassName} value={draft.progress} onChange={event => setDraft({ ...draft, progress: event.target.value })}>
          <option value="">All stages</option>{trackingStages.map(stage => <option key={stage} value={stage}>{trackingLabel(stage)}</option>)}
        </select></label>
        <label className="text-sm">Date sorting<select className={controlClassName} value={`${draft.sortBy}:${draft.descending ? "desc" : "asc"}`} onChange={event => {
          const [sortBy, direction] = event.target.value.split(":");
          setDraft({ ...draft, sortBy: sortBy as "latestActivity" | "submittedAt", descending: direction === "desc" });
        }}>
          <option value="latestActivity:desc">Latest activity first</option><option value="latestActivity:asc">Oldest activity first</option>
          <option value="submittedAt:desc">Latest submission first</option><option value="submittedAt:asc">Oldest submission first</option>
        </select></label>
      </div>
      <div className="flex gap-3"><Button type="submit">Apply filters</Button><Button type="button" variant="outline" onClick={() => { setDraft(defaultTrackingFilters); setFilters(defaultTrackingFilters); }}>Clear filters</Button></div>
    </form>
    {query.isPending ? <p role="status">Loading requisition tracking...</p> : query.isError ? <div role="alert" className="space-y-3">
      <p>{getApiErrorMessage(query.error, "Unable to load requisition tracking.")}</p><Button onClick={() => void query.refetch()}>Retry</Button>
    </div> : !data?.items.length ? <p>No matching requisitions in your access scope.</p> : <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="w-full text-left text-sm"><thead className="border-b border-border text-xs uppercase text-muted-foreground"><tr>
        {["Requisition", "Status / approval", "Lifecycle", "Quantities", "Delivery / receiving", "Dates", "Details"].map(label => <th key={label} scope="col" className="p-4">{label}</th>)}
      </tr></thead><tbody className="divide-y divide-border">{data.items.map(row => <tr key={row.id} className="align-top">
        <td className="p-4"><p className="font-medium">{row.requisitionNumber}</p><p>{row.creator ?? "Unknown creator"}</p><p className="text-xs text-muted-foreground">{row.department ?? "Unknown department"}</p></td>
        <td className="space-y-2 p-4"><RequisitionStatusBadge status={row.status} /><p className="text-xs">Approval: {trackingLabel(row.approvalStatus)}{row.currentApprovalStep !== null && ` · Step ${row.currentApprovalStep}`}</p></td>
        <td className="p-4"><span className="inline-flex rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{trackingLabel(row.lifecycleStage)}</span></td>
        <td className="min-w-64 p-4"><RequisitionTrackingQuantities row={row} /></td>
        <td className="p-4"><p>{trackingLabel(row.deliveryStatus)}</p><p className="text-xs text-muted-foreground">{trackingLabel(row.receivingStatus)}</p>{row.hasOpenException && <p className="mt-2 text-xs font-medium text-destructive">Open exception</p>}</td>
        <td className="whitespace-nowrap p-4 text-xs"><p>Activity: {formatDateTime(row.lastActivityAtUtc)}</p><p>Submitted: {row.submittedAtUtc ? formatDateTime(row.submittedAtUtc) : "Not recorded"}</p></td>
        <td className="p-4"><Link className="text-primary hover:underline" to={`/requisitions/tracking/${row.id}`} aria-label={`Open tracking ${row.requisitionNumber}`}>Open details</Link></td>
      </tr>)}</tbody></table>
    </div>}
    {!query.isPending && !query.isError && <nav aria-label="Tracking pagination" className="flex items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground">Page {filters.page} of {pages} · {data?.totalCount ?? 0} results</p>
      <div className="flex gap-2"><Button variant="outline" disabled={filters.page <= 1 || query.isFetching} onClick={() => setFilters({ ...filters, page: filters.page - 1 })}>Previous</Button>
        <Button variant="outline" disabled={filters.page >= pages || query.isFetching} onClick={() => setFilters({ ...filters, page: filters.page + 1 })}>Next</Button></div>
    </nav>}
  </section>;
}
