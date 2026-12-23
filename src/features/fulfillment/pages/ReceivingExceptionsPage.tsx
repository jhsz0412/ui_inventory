import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  Clock,
  LoaderCircle,
  PackageCheck,
  RefreshCw,
  Search,
  TriangleAlert,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import ForbiddenState from "@/features/auth/components/ForbiddenState";
import ReceivingDetailsDialog from "@/features/fulfillment/components/ReceivingDetailsDialog";
import { useReceivingDeliveries } from "@/features/fulfillment/hooks/use-receiving";
import type { ReceivingStatus } from "@/features/fulfillment/types/receiving";
import StatCard from "@/features/organization/shared/components/StatCard";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { formatQuantity } from "@/features/planning/shared/utils/format";
import { ApiError } from "@/services/api-error";
import { cn } from "@/lib/utils";

const statuses: Record<ReceivingStatus, string> = {
  PendingReceiving: "Pending receiving",
  PartiallyReceived: "Partially received",
  Received: "Received",
};

const statusClassNames: Record<ReceivingStatus, string> = {
  PendingReceiving:
    "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  PartiallyReceived: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  Received: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
};

const filterSelectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto";

export default function ReceivingExceptionsPage() {
  const query = useReceivingDeliveries();
  const [params] = useSearchParams();
  const [search, setSearch] = useState(params.get("q") ?? "");
  const [status, setStatus] = useState("");
  const [exception, setException] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const deliveries = query.data ?? [];

  useEffect(() => {
    if (!message) return;

    const timeoutId = window.setTimeout(() => setMessage(""), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [message]);

  if (
    query.isPending ||
    (query.isFetching && query.isStale && query.isFetchedAfterMount === false)
  ) {
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card p-12 text-sm text-muted-foreground"
      >
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        Loading receiving workspace…
      </div>
    );
  }
  if (query.error instanceof ApiError && query.error.status === 403) {
    return (
      <ForbiddenState description="Receiving & Exceptions is for the Processing Department and system administrators with receiving workspace access." />
    );
  }
  if (query.isError) {
    return (
      <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-6">
        <p role="alert" className="text-sm text-destructive">
          {getApiErrorMessage(query.error, "Unable to load receiving deliveries.")}
        </p>
        <Button variant="outline" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const term = search.trim().toLowerCase();
  const visible = deliveries.filter((delivery) => {
    const matchesException =
      exception === "" ||
      (exception === "Open" && delivery.openExceptions > 0) ||
      (exception === "UnderReview" && delivery.underReviewExceptions > 0) ||
      (exception === "Resolved" && delivery.resolvedExceptions > 0);
    return (
      matchesException &&
      (!status || status === delivery.status) &&
      (!term ||
        [delivery.deliveryNumber, delivery.requisitionNumber].some((value) =>
          value?.toLowerCase().includes(term),
        ))
    );
  });
  const hasFilters =
    search.trim() !== "" || status !== "" || exception !== "";

  const pendingCount = deliveries.filter(
    (delivery) => delivery.status === "PendingReceiving",
  ).length;
  const partialCount = deliveries.filter(
    (delivery) => delivery.status === "PartiallyReceived",
  ).length;
  const openExceptions = deliveries.reduce(
    (total, row) => total + row.openExceptions + row.underReviewExceptions,
    0,
  );
  const resolvedExceptions = deliveries.reduce(
    (total, row) => total + row.resolvedExceptions,
    0,
  );

  function clearFilters() {
    setSearch("");
    setStatus("");
    setException("");
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">OPERATIONS</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Receiving &amp; Exceptions
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Confirm deliveries, review discrepancies, and record returns.
          </p>
        </div>
        <Button
          variant="outline"
          className="h-10 gap-2 px-4"
          onClick={() => void query.refetch()}
          disabled={query.isFetching}
        >
          <RefreshCw
            className={cn("size-4", query.isFetching && "animate-spin")}
            aria-hidden="true"
          />
          Refresh
        </Button>
      </header>

      {message && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{message}</span>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Pending receiving"
          value={pendingCount}
          icon={Clock}
          valueClassName="text-amber-700 dark:text-amber-400"
        />
        <StatCard
          label="Partially received"
          value={partialCount}
          icon={PackageCheck}
          valueClassName="text-sky-700 dark:text-sky-400"
        />
        <StatCard
          label="Open exceptions"
          value={openExceptions}
          icon={TriangleAlert}
          valueClassName={
            openExceptions > 0
              ? "text-destructive"
              : "text-muted-foreground"
          }
        />
        <StatCard
          label="Resolved"
          value={resolvedExceptions}
          icon={CheckCircle2}
          valueClassName="text-emerald-700 dark:text-emerald-400"
        />
      </div>

      <Card className="gap-0 py-0">
        <div className="space-y-3 border-b border-border p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative sm:w-80">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  aria-label="Search receiving deliveries"
                  className="h-10 pl-9"
                  placeholder="Search delivery or requisition number"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              <select
                className={filterSelectClassName}
                aria-label="Receiving status"
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="">All receiving statuses</option>
                {Object.entries(statuses).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              <select
                className={filterSelectClassName}
                aria-label="Exception status"
                value={exception}
                onChange={(event) => setException(event.target.value)}
              >
                <option value="">All exception statuses</option>
                <option value="Open">Open</option>
                <option value="UnderReview">Under review</option>
                <option value="Resolved">Resolved</option>
              </select>
              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={clearFilters}
                  className="h-9 self-start px-3 text-muted-foreground"
                >
                  Clear filters
                </Button>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {visible.length} of {deliveries.length} deliveries
            </p>
          </div>
        </div>

        {!visible.length ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <PackageCheck className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {deliveries.length
                ? "No deliveries match these filters."
                : "No dispatched deliveries are available for receiving."}
            </p>
            {deliveries.length > 0 && (
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Try adjusting your search or filter selection.
              </p>
            )}
            {hasFilters && (
              <Button
                type="button"
                variant="outline"
                onClick={clearFilters}
                className="mt-4 h-10 px-4"
              >
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  {[
                    "Delivery",
                    "Requisition",
                    "Requesting department",
                    "Dispatched",
                    "Expected",
                    "Received",
                    "Remaining",
                    "Receiving status",
                    "Exceptions",
                    "Actions",
                  ].map((label) => (
                    <th
                      key={label}
                      scope="col"
                      className={cn(
                        "whitespace-nowrap px-4 py-3 font-medium",
                        ["Expected", "Received", "Remaining"].includes(label) &&
                          "text-right",
                        label === "Actions" && "text-right",
                      )}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visible.map((delivery) => {
                  const outstanding =
                    delivery.openExceptions + delivery.underReviewExceptions;

                  return (
                    <tr key={delivery.id} className="hover:bg-muted/30">
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex min-w-40 items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <PackageCheck
                              className="size-4"
                              aria-hidden="true"
                            />
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium">
                              {delivery.deliveryNumber}
                            </p>
                            {delivery.requisitionNumber && (
                              <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                                {delivery.requisitionNumber}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {delivery.requisitionNumber ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {delivery.requestingDepartment ?? "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {formatDateTime(delivery.dispatchedAtUtc)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                        {formatQuantity(delivery.expectedQuantity)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                        {formatQuantity(delivery.receivedQuantity)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                        {formatQuantity(delivery.remainingQuantity)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
                            statusClassNames[delivery.status],
                          )}
                        >
                          {statuses[delivery.status]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {outstanding > 0 ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive">
                            <TriangleAlert
                              className="size-3"
                              aria-hidden="true"
                            />
                            {outstanding} unresolved
                          </span>
                        ) : delivery.resolvedExceptions ? (
                          <span className="text-xs text-muted-foreground">
                            {delivery.resolvedExceptions} resolved
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          aria-label={`Open ${delivery.deliveryNumber}`}
                          onClick={() => {
                            setMessage("");
                            setOpenId(delivery.id);
                          }}
                        >
                          Open details
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {openId && (
        <ReceivingDetailsDialog
          key={openId}
          id={openId}
          onClose={() => setOpenId(null)}
        />
      )}
    </section>
  );
}
