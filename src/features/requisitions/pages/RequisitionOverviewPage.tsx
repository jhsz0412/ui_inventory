import { ClipboardList } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import StatCard from "@/features/organization/shared/components/StatCard";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import RequisitionStatusBadge from "@/features/requisitions/components/RequisitionStatusBadge";
import { useRequisitionOverview } from "@/features/requisitions/hooks/use-requisition-overview";
import { usePermissions } from "@/features/auth/hooks/use-permissions";

const statistics = [
  ["Draft", "Draft"], ["Submitted", "Submitted"],
  ["ApprovalInProgress", "Approval in progress"], ["Approved", "Approved"],
  ["Rejected", "Rejected"], ["Cancelled", "Cancelled"],
  ["FulfillmentInProgress", "Fulfillment in progress"], ["Dispatched", "Dispatched"],
  ["PartiallyReceived", "Partially received"], ["Completed", "Completed"],
  ["OpenExceptions", "Open exceptions"],
] as const;

export default function RequisitionOverviewPage() {
  const query = useRequisitionOverview();
  const { hasPermission } = usePermissions();
  if (query.isPending) return <p role="status">Loading requisition overview...</p>;
  if (query.isError) return <div role="alert" className="space-y-3">
    <p>Unable to load requisition overview.</p>
    <Button onClick={() => void query.refetch()}>Retry</Button>
  </div>;
  const overview = query.data;
  return <div className="space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-2xl font-semibold">Requisition Overview</h1>
        <p className="text-sm text-muted-foreground">{overview.accessScope === "Global" ? "Global requisition activity" : overview.accessScope === "ProcessingDepartment" ? "Authorized processing activity" : "Your department's requisition activity"}</p>
      </div>
      <div className="flex gap-3 items-center">
        <Link className="text-sm text-primary hover:underline" to="/requisitions/history">History &amp; Audit</Link>
        <Link className="text-sm text-primary hover:underline" to="/requisitions/tracking">Requisition Tracking</Link>
        <Link className="text-sm text-primary hover:underline" to="/requisitions">Department Requisitions</Link>
        <Button disabled={query.isFetching} onClick={() => void query.refetch()}>{query.isFetching ? "Refreshing..." : "Refresh"}</Button>
      </div>
    </header>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Total requisitions" value={overview.total} icon={ClipboardList} />
      {statistics.map(([key, label]) => <StatCard key={key} label={label} value={overview.counts[key] ?? 0} icon={ClipboardList} />)}
    </div>
    <p className="text-sm text-muted-foreground">Activity counts can overlap. Approval in progress is a submitted requisition with an active workflow. Completed means fulfillment has completed receiving. Open exceptions includes exceptions under review.</p>
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="font-semibold mb-4">Recent requisitions</h2>
      {overview.total === 0 ? <p>No requisitions are available in your access scope.</p> :
        <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <thead><tr className="border-b border-border"><th className="p-3">Requisition</th><th className="p-3">Status</th><th className="p-3">Requested</th><th className="p-3">Details</th></tr></thead>
          <tbody>{overview.recentRequisitions.map(row => <tr key={row.id} className="border-b border-border">
            <td className="p-3">{row.requisitionNumber}</td><td className="p-3"><RequisitionStatusBadge status={row.status} /></td>
            <td className="p-3">{formatDateTime(row.requestedAtUtc)}</td>
            <td className="p-3"><Link className="text-primary hover:underline" to={overview.accessScope === "ProcessingDepartment" ? (row.fulfillmentId ? `/fulfillment/${row.fulfillmentId}` : "/fulfillment") : `/requisitions/${row.id}`}>View {row.requisitionNumber}</Link>
              {overview.accessScope !== "ProcessingDepartment" && row.fulfillmentId && hasPermission("fulfillment.read") && <Link className="ml-3 text-primary hover:underline" to={`/fulfillment/${row.fulfillmentId}`}>Fulfillment</Link>}
            </td>
          </tr>)}</tbody>
        </table></div>}
    </section>
  </div>;
}
