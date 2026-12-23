import { ArrowUpRight, ClipboardList, Hourglass, ShieldCheck, TriangleAlert } from "lucide-react";
import { Link } from "react-router-dom";

import { usePermissions } from "@/features/auth/hooks/use-permissions";
import StatCard from "@/features/organization/shared/components/StatCard";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import RequisitionStatusBadge from "@/features/requisitions/components/RequisitionStatusBadge";
import { RequisitionResultState, RequisitionWorkspaceHeader } from "@/features/requisitions/components/RequisitionWorkspace";
import { useRequisitionOverview } from "@/features/requisitions/hooks/use-requisition-overview";

const activityGroups = [
  { label: "Requests and approvals", counts: [
    ["Draft", "Draft"], ["Submitted", "Submitted"], ["Approved", "Approved"],
    ["Returned", "Returned for revision"], ["Rejected", "Rejected"], ["Cancelled", "Cancelled"],
  ] },
  { label: "Fulfillment and receiving", counts: [
    ["FulfillmentInProgress", "Fulfillment in progress"],
    ["Dispatched", "Dispatched"], ["PartiallyReceived", "Partially received"],
  ] },
] as const;

export default function RequisitionOverviewPage() {
  const query = useRequisitionOverview();
  const { hasPermission } = usePermissions();
  const overview = query.data;
  const processingScope = overview?.accessScope === "ProcessingDepartment";
  const description = overview?.accessScope === "Global"
    ? "Global requisition activity"
    : processingScope
      ? "Authorized processing activity"
      : "Your department's requisition activity";
  const refresh = () => void query.refetch();

  return (
    <section className="space-y-5">
      <RequisitionWorkspaceHeader
        title="Requisition Overview"
        description={description}
        onRefresh={refresh}
        isFetching={query.isFetching}
      />
      {query.isPending || query.isError || !overview ? (
        <div className="rounded-xl border border-border bg-card">
          {query.isPending
            ? <RequisitionResultState loading message="Loading requisition overview..." />
            : <RequisitionResultState message="Unable to load requisition overview." onRetry={refresh} />}
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total requisitions" value={overview.total} icon={ClipboardList} />
            <StatCard label="Approval in progress" value={overview.counts.ApprovalInProgress ?? 0} icon={Hourglass} />
            <StatCard label="Open exceptions" value={overview.counts.OpenExceptions ?? 0} icon={TriangleAlert} valueClassName="text-destructive" />
            <StatCard label="Completed receiving" value={overview.counts.Completed ?? 0} icon={ShieldCheck} />
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            {activityGroups.map(({ label, counts }) => (
              <section key={label} className="rounded-xl border border-border bg-card">
                <h2 className="border-b border-border px-4 py-3 font-semibold">{label}</h2>
                <dl className="grid gap-x-4 gap-y-2 px-4 py-3 sm:grid-cols-2">
                  {counts.map(([key, name]) => (
                    <div key={key} className="flex items-center justify-between gap-3 rounded-lg bg-muted/40 px-3 py-2 text-sm">
                      <dt className="text-muted-foreground">{name}</dt>
                      <dd className="font-semibold tabular-nums">{overview.counts[key] ?? 0}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Activity counts can overlap. Approval in progress is a submitted requisition with an active workflow.
            Open exceptions includes exceptions under review.
          </p>
          <section className="rounded-xl border border-border bg-card">
            <h2 className="border-b border-border px-4 py-3 font-semibold">Recent requisitions</h2>
            {overview.recentRequisitions.length === 0 ? (
              <RequisitionResultState message="No requisitions are available in your access scope." />
            ) : (
              <ul className="divide-y divide-border">
                {overview.recentRequisitions.map((row) => (
                  <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                        <ClipboardList className="size-4" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="font-medium">{row.requisitionNumber}</p>
                        <p className="text-xs text-muted-foreground">
                          <time dateTime={row.requestedAtUtc}>{formatDateTime(row.requestedAtUtc)}</time>
                        </p>
                      </div>
                    </div>
                    <RequisitionStatusBadge status={row.status} />
                    <div className="flex flex-wrap items-center gap-3 text-sm">
                      {!processingScope && row.fulfillmentId && hasPermission("fulfillment.read") && (
                        <Link className="text-muted-foreground hover:text-foreground hover:underline" to={`/fulfillment/${row.fulfillmentId}`}>
                          Fulfillment
                        </Link>
                      )}
                      <Link
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                        to={processingScope
                          ? (row.fulfillmentId ? `/fulfillment/${row.fulfillmentId}` : "/fulfillment")
                          : `/requisitions/${row.id}`}
                      >
                        View {row.requisitionNumber}
                        <ArrowUpRight className="size-4" aria-hidden="true" />
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </section>
  );
}
