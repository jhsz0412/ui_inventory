import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import RequisitionStatusBadge from "@/features/requisitions/components/RequisitionStatusBadge";
import FulfillmentStatusBadge from "@/features/fulfillment/components/FulfillmentStatusBadge";
import RequisitionTrackingQuantities from "@/features/requisitions/components/RequisitionTrackingQuantities";
import { useRequisitionTrackingDetail } from "@/features/requisitions/hooks/use-requisition-tracking";
import { trackingLabel } from "@/features/requisitions/types/requisition-tracking";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";

export default function RequisitionTrackingDetailsPage() {
  const { requisitionId } = useParams();
  const query = useRequisitionTrackingDetail(requisitionId);
  if (query.isPending) return <p role="status">Loading tracking details...</p>;
  if (query.isError) return <div role="alert" className="space-y-3"><p>{getApiErrorMessage(query.error, "Tracking is unavailable for this requisition.")}</p><Button onClick={() => void query.refetch()}>Retry</Button><Link className="block text-primary" to="/requisitions/tracking">Back to tracking</Link></div>;
  const { requisition: row, timeline } = query.data;
  return <section className="space-y-6">
    <Link className="text-sm text-primary hover:underline" to="/requisitions/tracking">Back to tracking</Link>
    <header><h1 className="text-2xl font-semibold">Tracking {row.requisitionNumber}</h1><p className="mt-1 text-sm text-muted-foreground">{row.creator ?? "Unknown creator"} · {row.department ?? "Unknown department"} · Read-only</p></header>
    <div className="grid gap-6 rounded-xl border border-border bg-card p-5 md:grid-cols-2">
      <div className="space-y-3"><RequisitionStatusBadge status={row.status} /><p>Lifecycle: {trackingLabel(row.lifecycleStage)}</p>
        <p>Approval: {trackingLabel(row.approvalStatus)}{row.currentApprovalStep !== null && ` · Step ${row.currentApprovalStep}`}</p>
        <p className="text-sm">Final approval: {row.finalApprovedAtUtc ? formatDateTime(row.finalApprovedAtUtc) : "Not recorded"}</p>
        {row.fulfillmentStatus && <FulfillmentStatusBadge status={row.fulfillmentStatus} />}
        <p className="text-sm">Delivery: {trackingLabel(row.deliveryStatus)} · Receiving: {trackingLabel(row.receivingStatus)}</p>
        {row.hasOpenException && <p className="text-sm text-destructive">Open exception — including discrepancies under review</p>}
      </div>
      <div className="space-y-4"><RequisitionTrackingQuantities row={row} />
        <p className="text-xs text-muted-foreground">Outstanding is approved quantity less recorded receipts, floored at zero. Issued, dispatched and received quantities are cumulative recorded movements; returns remain separate history.</p>
        <p className="text-xs text-muted-foreground">Last activity: {formatDateTime(row.lastActivityAtUtc)}</p></div>
    </div>
    <section className="rounded-xl border border-border bg-card p-5">
      <h2 className="font-semibold">Timeline</h2><p className="mt-1 text-sm text-muted-foreground">Available persisted milestones, oldest first. Submission uses approval-start time; preparation completion uses verification. Missing historical timestamps are not inferred.</p>
      {timeline.length === 0 ? <p className="mt-4">No recorded events.</p> : <ol className="mt-5 space-y-4 border-l border-border pl-5">
        {timeline.map(event => <li key={event.id} className="space-y-1"><p className="font-medium">{trackingLabel(event.eventType)}</p>
          <p className="text-xs text-muted-foreground"><time dateTime={event.occurredAtUtc}>{formatDateTime(event.occurredAtUtc)}</time> · {event.source}{event.referenceNumber && ` · ${event.referenceNumber}`}</p></li>)}
      </ol>}
    </section>
  </section>;
}
