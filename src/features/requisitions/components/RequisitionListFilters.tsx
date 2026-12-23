import { useState } from "react";
import { Button } from "@/components/ui/button";
import { RequisitionAdvancedFilters } from "@/features/requisitions/components/RequisitionWorkspace";
import { defaultRequisitionListFilters } from "@/features/requisitions/types/requisition-list";
import type { RequisitionListFilters as Filters, RequisitionListOption } from "@/features/requisitions/types/requisition-list";

const controlClassName = "mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm";

export default function RequisitionListFilters({ filters, creators, fiscalYears, onApply, onClear }: {
  filters: Filters;
  creators: RequisitionListOption[];
  fiscalYears: RequisitionListOption[];
  onApply: (filters: Filters) => void;
  onClear: () => void;
}) {
  const [draft, setDraft] = useState(filters);
  const advancedCount = [
    filters.fiscalYearId,
    filters.creatorId,
    filters.fromDate,
    filters.toDate,
    filters.sortBy !== defaultRequisitionListFilters.sortBy || !filters.descending,
    filters.pageSize !== defaultRequisitionListFilters.pageSize,
  ].filter(Boolean).length;
  function update(field: keyof Filters, value: string | number | boolean) {
    setDraft(previous => ({ ...previous, [field]: value }));
  }
  return <form className="space-y-4 rounded-xl border border-border bg-card p-4" onSubmit={event => {
    event.preventDefault();
    onApply({ ...draft, search: draft.search.trim(), page: 1 });
  }}>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <label className="text-sm sm:col-span-2">Search
        <input type="search" className={controlClassName} value={draft.search} maxLength={200} onChange={event => update("search", event.target.value)} placeholder="Requisition number, purpose, creator or recipient" />
      </label>
      <label className="text-sm">Status
        <select className={controlClassName} value={draft.status} onChange={event => update("status", event.target.value)}>
          <option value="">All statuses</option>
          {["Draft", "Submitted", "Approved", "Returned", "Rejected", "Cancelled", "FulfillmentInProgress", "Fulfilled"].map(status => <option key={status} value={status}>{status === "FulfillmentInProgress" ? "Fulfillment in progress" : status}</option>)}
        </select>
      </label>
      <label className="text-sm">Approval
        <select className={controlClassName} value={draft.approvalStatus} onChange={event => update("approvalStatus", event.target.value)}>
          <option value="">All approval statuses</option><option value="NotStarted">Not started</option>
          <option value="InProgress">In progress</option><option value="Approved">Approved</option><option value="Rejected">Rejected</option>
        </select>
      </label>
    </div>
    <RequisitionAdvancedFilters count={advancedCount}>
      <label className="text-sm">Fiscal year
        <select className={controlClassName} value={draft.fiscalYearId} onChange={event => update("fiscalYearId", event.target.value)}>
          <option value="">All fiscal years</option>{fiscalYears.map(year => <option key={year.id} value={year.id}>{year.label}</option>)}
        </select>
      </label>
      <label className="text-sm">Creator
        <select className={controlClassName} value={draft.creatorId} onChange={event => update("creatorId", event.target.value)}>
          <option value="">All creators</option>{creators.map(creator => <option key={creator.id} value={creator.id}>{creator.label}</option>)}
        </select>
      </label>
      <label className="text-sm">From date (UTC)
        <input type="date" className={controlClassName} value={draft.fromDate} max={draft.toDate || undefined} onChange={event => update("fromDate", event.target.value)} />
      </label>
      <label className="text-sm">To date (UTC)
        <input type="date" className={controlClassName} value={draft.toDate} min={draft.fromDate || undefined} onChange={event => update("toDate", event.target.value)} />
      </label>
      <label className="text-sm">Sort
        <select className={controlClassName} value={`${draft.sortBy}:${draft.descending ? "desc" : "asc"}`} onChange={event => {
          const [sortBy, direction] = event.target.value.split(":");
          setDraft(previous => ({ ...previous, sortBy, descending: direction === "desc" }));
        }}>
          <option value="requestedAt:desc">Newest first</option><option value="requestedAt:asc">Oldest first</option>
          <option value="number:asc">Number A–Z</option><option value="number:desc">Number Z–A</option>
          <option value="status:asc">Status ascending</option><option value="status:desc">Status descending</option>
          <option value="purpose:asc">Purpose A–Z</option><option value="purpose:desc">Purpose Z–A</option>
        </select>
      </label>
      <label className="text-sm">Page size
        <select className={controlClassName} value={draft.pageSize} onChange={event => update("pageSize", Number(event.target.value))}>
          {[10, 25, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}
        </select>
      </label>
    </RequisitionAdvancedFilters>
    <div className="flex flex-wrap items-center gap-3">
      <Button type="submit">Apply filters</Button>
      <Button type="button" variant="outline" onClick={onClear}>Clear filters</Button>
    </div>
  </form>;
}
