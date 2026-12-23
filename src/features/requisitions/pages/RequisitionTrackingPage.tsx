import { useState } from "react";
import { ArrowUpRight, Search, TriangleAlert } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import RequisitionStatusBadge from "@/features/requisitions/components/RequisitionStatusBadge";
import RequisitionTrackingQuantities from "@/features/requisitions/components/RequisitionTrackingQuantities";
import { RequisitionPagination, RequisitionResultState, RequisitionWorkspaceHeader } from "@/features/requisitions/components/RequisitionWorkspace";
import { useRequisitionTracking } from "@/features/requisitions/hooks/use-requisition-tracking";
import { defaultTrackingFilters, trackingLabel, trackingStages } from "@/features/requisitions/types/requisition-tracking";

const controlClassName = "mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm";
const statuses = ["Draft", "Submitted", "Approved", "Returned", "Rejected", "Cancelled", "FulfillmentInProgress", "Fulfilled"];

export default function RequisitionTrackingPage() {
  const [filters, setFilters] = useState(defaultTrackingFilters);
  const [draft, setDraft] = useState(defaultTrackingFilters);
  const query = useRequisitionTracking(filters);
  const data = query.data;
  const total = data?.totalCount ?? 0;
  const pages = Math.max(1, Math.ceil(total / filters.pageSize));
  const refresh = () => void query.refetch();

  return (
    <section className="space-y-5">
      <RequisitionWorkspaceHeader
        title="Requisition Tracking"
        description="Follow requests from approval through delivery and receiving."
        onRefresh={refresh}
        isFetching={query.isFetching}
      />
      <div className="rounded-xl border border-border bg-card">
        <form
          className="space-y-3 border-b border-border p-4"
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
                <Input
                  type="search"
                  className="h-10 pl-9"
                  placeholder="e.g. REQ-2026-001"
                  maxLength={200}
                  value={draft.search}
                  onChange={(event) => setDraft({ ...draft, search: event.target.value })}
                />
              </span>
            </label>
            <label className="text-sm font-medium">
              Status
              <select className={controlClassName} value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>
                <option value="">All statuses</option>
                {statuses.map((status) => <option key={status} value={status}>{trackingLabel(status)}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium">
              Progress
              <select className={controlClassName} value={draft.progress} onChange={(event) => setDraft({ ...draft, progress: event.target.value })}>
                <option value="">All stages</option>
                {trackingStages.map((stage) => <option key={stage} value={stage}>{trackingLabel(stage)}</option>)}
              </select>
            </label>
            <label className="text-sm font-medium">
              Date sorting
              <select
                className={controlClassName}
                value={`${draft.sortBy}:${draft.descending ? "desc" : "asc"}`}
                onChange={(event) => {
                  const [sortBy, direction] = event.target.value.split(":");
                  setDraft({ ...draft, sortBy: sortBy === "submittedAt" ? "submittedAt" : "latestActivity", descending: direction === "desc" });
                }}
              >
                <option value="latestActivity:desc">Latest activity first</option>
                <option value="latestActivity:asc">Oldest activity first</option>
                <option value="submittedAt:desc">Latest submission first</option>
                <option value="submittedAt:asc">Oldest submission first</option>
              </select>
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit">Apply filters</Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => { setDraft(defaultTrackingFilters); setFilters(defaultTrackingFilters); }}
            >
              Clear filters
            </Button>
          </div>
        </form>

        {query.isPending ? (
          <RequisitionResultState loading message="Loading requisition tracking..." />
        ) : query.isError ? (
          <RequisitionResultState message={getApiErrorMessage(query.error, "Unable to load requisition tracking.")} onRetry={refresh} />
        ) : !data?.items.length ? (
          <RequisitionResultState message="No matching requisitions in your access scope." />
        ) : (
          <div className="overflow-x-auto">
            <table aria-label="Requisition tracking results" className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  {["Requisition", "Progress", "Quantities", "Delivery and receiving", "Activity"].map((label) => (
                    <th key={label} scope="col" className="px-4 py-3 font-medium">{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.items.map((row) => (
                  <tr key={row.id} className="align-top hover:bg-muted/30">
                    <th scope="row" className="min-w-44 px-4 py-3 text-left font-normal">
                      <Link
                        className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                        to={`/requisitions/tracking/${row.id}`}
                        aria-label={`Open tracking ${row.requisitionNumber}`}
                      >
                        {row.requisitionNumber}
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </Link>
                      <p className="mt-1">{row.creator ?? "Unknown creator"}</p>
                      <p className="text-xs text-muted-foreground">{row.department ?? "Unknown department"}</p>
                    </th>
                    <td className="min-w-40 space-y-1 px-4 py-3">
                      <p className="font-medium">{trackingLabel(row.lifecycleStage)}</p>
                      <RequisitionStatusBadge status={row.status} />
                      <p className="text-xs text-muted-foreground">
                        Approval: {trackingLabel(row.approvalStatus)}
                        {row.currentApprovalStep !== null && ` · Step ${row.currentApprovalStep}`}
                      </p>
                    </td>
                    <td className="min-w-64 px-4 py-3"><RequisitionTrackingQuantities row={row} /></td>
                    <td className="min-w-36 space-y-1 px-4 py-3">
                      <p>{trackingLabel(row.deliveryStatus)}</p>
                      <p className="text-xs text-muted-foreground">{trackingLabel(row.receivingStatus)}</p>
                      {row.hasOpenException && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-destructive/10 px-2 py-1 text-xs text-destructive">
                          <TriangleAlert className="size-3" aria-hidden="true" /> Open exception
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs">
                      <p><time dateTime={row.lastActivityAtUtc}>{formatDateTime(row.lastActivityAtUtc)}</time></p>
                      <p className="mt-1 text-muted-foreground">
                        Submitted: {row.submittedAtUtc ? formatDateTime(row.submittedAtUtc) : "Not recorded"}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!query.isPending && !query.isError && (
          <RequisitionPagination label="Tracking pagination" page={filters.page} pages={pages} total={total}
            fetching={query.isFetching} onPageChange={(page) => setFilters((current) => ({ ...current, page }))} />
        )}
      </div>
    </section>
  );
}
