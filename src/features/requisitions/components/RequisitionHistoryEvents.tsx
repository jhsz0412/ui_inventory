import { Link } from "react-router-dom";
import { History } from "lucide-react";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { trackingLabel } from "@/features/requisitions/types/requisition-tracking";
import type { RequisitionHistoryEvent } from "@/features/requisitions/types/requisition-history";

export default function RequisitionHistoryEvents({ events }: { events: RequisitionHistoryEvent[] }) {
  return <ol aria-label="Audit event timeline" className="ml-3 space-y-4 border-l border-border pl-5 sm:ml-4 sm:pl-7">
    {events.map(event => <li key={event.id} className="relative space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
      <span className="absolute top-4 -left-[2.125rem] grid size-6 place-items-center rounded-full border border-border bg-background text-muted-foreground sm:top-5 sm:-left-[2.625rem]">
        <History className="size-3" aria-hidden="true" />
      </span>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="font-semibold">{trackingLabel(event.action)}</h2>
          <Link className="text-sm text-primary hover:underline" to={`/requisitions/history/${event.requisitionId}`}>{event.requisitionNumber}</Link></div>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <time dateTime={event.occurredAtUtc}>{formatDateTime(event.occurredAtUtc)}</time>
          <span className="rounded-md bg-muted px-2 py-1">{event.source}</span>
        </div>
      </div>
      <p className="text-sm">Acting employee: {event.actor ?? event.actorEmployeeId ?? "Not recorded"}</p>
      {(event.previousStatus || event.newStatus) && <p className="text-sm">Status: {event.previousStatus ? trackingLabel(event.previousStatus) : "Not recorded"} → {event.newStatus ? trackingLabel(event.newStatus) : "Not recorded"}</p>}
      {event.remarks && <p className="rounded-md bg-muted/40 px-3 py-2 whitespace-pre-wrap break-words text-sm text-muted-foreground">{event.remarks}</p>}
      <dl className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-muted-foreground">
        {(event.deliveryNumber || event.deliveryId) && <div><dt className="inline font-medium">Delivery: </dt><dd className="inline">{event.deliveryNumber ?? event.deliveryId}</dd></div>}
        {(event.issuanceNumber || event.issuanceId) && <div><dt className="inline font-medium">Issuance: </dt><dd className="inline">{event.issuanceNumber ?? event.issuanceId}</dd></div>}
        {event.exceptionId && <div><dt className="inline font-medium">Exception: </dt><dd className="inline">{event.exceptionId}{event.exceptionType && ` · ${trackingLabel(event.exceptionType)}`}{event.exceptionStatus && ` · ${trackingLabel(event.exceptionStatus)}`}</dd></div>}
        {event.relatedReference && <div><dt className="inline font-medium">Related reference: </dt><dd className="inline">{event.relatedReference}</dd></div>}
      </dl>
    </li>)}
  </ol>;
}
