import { useState } from "react";
import { useSearchParams } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import ForbiddenState from "@/features/auth/components/ForbiddenState";
import ReceivingDetailsDialog from "@/features/fulfillment/components/ReceivingDetailsDialog";
import { useReceivingDeliveries } from "@/features/fulfillment/hooks/use-receiving";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { formatQuantity } from "@/features/planning/shared/utils/format";
import { ApiError } from "@/services/api-error";

const statuses = {
  PendingReceiving: "Pending receiving",
  PartiallyReceived: "Partially received",
  Received: "Received",
} as const;
const selectClass = "h-9 rounded-md border border-input bg-background px-3 text-sm";

export default function ReceivingExceptionsPage() {
  const query = useReceivingDeliveries();
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") ?? "");
  const [status, setStatus] = useState("");
  const [exception, setException] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const deliveries = query.data ?? [];

  if (query.isPending || (query.isFetching && query.isStale && query.isFetchedAfterMount === false))
    return <p role="status">Loading receiving workspace…</p>;
  if (query.error instanceof ApiError && query.error.status === 403)
    return <ForbiddenState description="Receiving & Exceptions is for the Processing Department and system administrators with receiving workspace access." />;
  if (query.isError)
    return (
      <div className="space-y-3">
        <p role="alert">{getApiErrorMessage(query.error, "Unable to load receiving deliveries.")}</p>
        <Button onClick={() => void query.refetch()}>Try again</Button>
      </div>
    );

  const term = search.trim().toLowerCase();
  const visible = deliveries.filter((delivery) => {
    const matchesException = exception === "" ||
      (exception === "Open" && delivery.openExceptions > 0) ||
      (exception === "UnderReview" && delivery.underReviewExceptions > 0) ||
      (exception === "Resolved" && delivery.resolvedExceptions > 0);
    return matchesException && (!status || status === delivery.status) &&
      (!term || [delivery.deliveryNumber, delivery.requisitionNumber].some((value) => value?.toLowerCase().includes(term)));
  });

  const cards = [
    ["Pending receiving", deliveries.filter((delivery) => delivery.status === "PendingReceiving").length],
    ["Partially received", deliveries.filter((delivery) => delivery.status === "PartiallyReceived").length],
    ["Open exceptions", deliveries.reduce((total, row) => total + row.openExceptions + row.underReviewExceptions, 0)],
    ["Resolved", deliveries.reduce((total, row) => total + row.resolvedExceptions, 0)],
  ] as const;

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Receiving &amp; Exceptions</h1>
          <p className="mt-1 text-sm text-muted-foreground">Confirm deliveries, review discrepancies, and record returns.</p>
        </div>
        <Button variant="outline" onClick={() => void query.refetch()} disabled={query.isFetching}>Refresh</Button>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value]) => (
          <Card key={label} className="gap-2 px-5 py-4">
            <span className="text-sm text-muted-foreground">{label}</span>
            <p className="text-2xl font-semibold tabular-nums">{value}</p>
          </Card>
        ))}
      </div>

      <Card className="gap-0 py-0">
        <div className="flex flex-wrap gap-3 border-b border-border p-4">
          <Input type="search" aria-label="Search receiving deliveries" className="min-w-48 flex-1"
            placeholder="Search delivery or requisition number" value={search}
            onChange={(event) => setSearch(event.target.value)} />
          <select className={selectClass} aria-label="Receiving status" value={status}
            onChange={(event) => setStatus(event.target.value)}>
            <option value="">All receiving statuses</option>
            {Object.entries(statuses).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <select className={selectClass} aria-label="Exception status" value={exception}
            onChange={(event) => setException(event.target.value)}>
            <option value="">All exception statuses</option>
            <option value="Open">Open</option>
            <option value="UnderReview">Under review</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>
        {!visible.length ? (
          <p className="p-6 text-sm text-muted-foreground">
            {deliveries.length ? "No deliveries match these filters." : "No dispatched deliveries are available for receiving."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/60 text-muted-foreground">
                <tr>
                  {["Delivery", "Requisition", "Requesting department", "Dispatched", "Expected",
                    "Received", "Remaining", "Receiving status", "Exceptions", "Actions"].map((label) =>
                    <th key={label} scope="col" className="whitespace-nowrap px-4 py-3 font-medium">{label}</th>,
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visible.map((delivery) => {
                  const outstanding = delivery.openExceptions + delivery.underReviewExceptions;
                  return (
                    <tr key={delivery.id} className="hover:bg-muted/30">
                      <td className="whitespace-nowrap px-4 py-3 font-medium">{delivery.deliveryNumber}</td>
                      <td className="whitespace-nowrap px-4 py-3">{delivery.requisitionNumber ?? "—"}</td>
                      <td className="px-4 py-3">{delivery.requestingDepartment ?? "—"}</td>
                      <td className="whitespace-nowrap px-4 py-3">{formatDateTime(delivery.dispatchedAtUtc)}</td>
                      <td className="px-4 py-3 tabular-nums">{formatQuantity(delivery.expectedQuantity)}</td>
                      <td className="px-4 py-3 tabular-nums">{formatQuantity(delivery.receivedQuantity)}</td>
                      <td className="px-4 py-3 tabular-nums">{formatQuantity(delivery.remainingQuantity)}</td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">{statuses[delivery.status]}</span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {outstanding > 0 ? `${outstanding} unresolved` : delivery.resolvedExceptions ? `${delivery.resolvedExceptions} resolved` : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <Button variant="outline" size="sm" aria-label={`Open ${delivery.deliveryNumber}`}
                          onClick={() => setOpenId(delivery.id)}>Open details</Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {openId && <ReceivingDetailsDialog key={openId} id={openId} onClose={() => setOpenId(null)} />}
    </section>
  );
}
