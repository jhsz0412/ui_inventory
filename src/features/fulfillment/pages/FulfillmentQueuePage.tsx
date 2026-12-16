import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  ClipboardCheck,
  Eye,
  LoaderCircle,
  RefreshCw,
  Search,
} from "lucide-react";
import { Link } from "react-router-dom";

import {
  acceptFulfillment,
} from "@/features/fulfillment/api/fulfillment-api";
import FulfillmentStatusBadge from "@/features/fulfillment/components/FulfillmentStatusBadge";
import {
  fulfillmentQueryKey,
  useFulfillmentQueue,
} from "@/features/fulfillment/hooks/use-fulfillment";
import { FULFILLMENT_PERMISSIONS } from "@/features/fulfillment/permissions";
import type { FulfillmentQueueItem } from "@/features/fulfillment/types/fulfillment";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { formatQuantity } from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

export default function FulfillmentQueuePage() {
  const { hasPermission } = usePermissions();
  const canAccept = hasPermission(FULFILLMENT_PERMISSIONS.accept);
  const queryClient = useQueryClient();
  const queueQuery = useFulfillmentQueue();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [accepting, setAccepting] = useState<FulfillmentQueueItem | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const acceptMutation = useMutation({
    mutationFn: (requisitionId: string) => acceptFulfillment(requisitionId),
    onSuccess: async (details) => {
      setAccepting(null);
      setSuccessMessage(
        `Requisition ${details.requisitionNumber} accepted for processing.`,
      );
      await queryClient.invalidateQueries({ queryKey: fulfillmentQueryKey });
      window.setTimeout(() => setSuccessMessage(""), 6000);
    },
  });

  const queue = queueQuery.data ?? [];

  const statuses = useMemo(
    () => Array.from(new Set(queue.map((row) => row.fulfillmentStatus))).sort(),
    [queue],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();

    return queue.filter((row) => {
      if (statusFilter !== "All" && row.fulfillmentStatus !== statusFilter) {
        return false;
      }

      if (!term) {
        return true;
      }

      return [
        row.requisitionNumber,
        row.requestingDepartmentName,
        row.requestingDepartmentCode,
        row.requestedByEmployeeName,
      ]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(term));
    });
  }, [queue, search, statusFilter]);

  const loadErrorMessage = queueQuery.isError
    ? getApiErrorMessage(
        queueQuery.error,
        "Unable to load the fulfillment queue.",
      )
    : "";

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">OPERATIONS</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Fulfillment Queue
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Fully approved requisitions across all requesting departments,
            ordered by final approval time (oldest first).
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => void queueQuery.refetch()}
          disabled={queueQuery.isFetching}
          className="h-10 px-4"
        >
          <RefreshCw
            className={cn(
              "size-4",
              queueQuery.isFetching && "animate-spin",
            )}
            aria-hidden="true"
          />
          {queueQuery.isFetching ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-semibold">Eligible requisitions</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {queueQuery.isPending
                ? "Loading queue..."
                : `${filtered.length} of ${queue.length} requisition${
                    queue.length === 1 ? "" : "s"
                  }`}
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search requisition, department, employee"
                className="h-10 w-full pl-9 sm:w-72"
                aria-label="Search fulfillment queue"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className={cn(selectClassName, "sm:w-48")}
              aria-label="Filter by fulfillment status"
            >
              <option value="All">All statuses</option>
              {statuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>
        </div>

        {queueQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading queue...
          </div>
        ) : queueQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load the fulfillment queue</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void queueQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : queue.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ClipboardCheck className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">No requisitions waiting</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              A requisition enters this queue after every approval step is
              complete.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No requisitions match your search or filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Requisition</th>
                  <th className="px-4 py-3 font-medium">Requesting department</th>
                  <th className="px-4 py-3 font-medium">Requested by</th>
                  <th className="px-4 py-3 font-medium">Final approval</th>
                  <th className="px-4 py-3 font-medium">Items</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Processing</th>
                  <th className="px-4 py-3 font-medium">Preparation</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((row) => (
                  <tr key={row.requisitionId} className="align-top">
                    <td className="px-4 py-3">
                      <p className="font-medium">{row.requisitionNumber}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Created {formatDateTime(row.requestedAtUtc)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      {row.requestingDepartmentName ?? "—"}
                      {row.requestingDepartmentCode && (
                        <p className="text-xs text-muted-foreground">
                          {row.requestingDepartmentCode}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {row.requestedByEmployeeName ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      {formatDateTime(row.finalApprovedAtUtc)}
                    </td>
                    <td className="px-4 py-3">{row.itemCount}</td>
                    <td className="px-4 py-3">
                      <FulfillmentStatusBadge
                        status={row.fulfillmentStatus}
                      />
                    </td>
                    <td className="px-4 py-3">
                      {row.processingEmployeeName ?? "—"}
                      {row.acceptedAtUtc && (
                        <p className="text-xs text-muted-foreground">
                          {formatDateTime(row.acceptedAtUtc)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {formatQuantity(row.totalPreparedQuantity)} /{" "}
                      {formatQuantity(row.totalApprovedQuantity)}
                      <p className="text-xs text-muted-foreground">
                        {row.itemsFullyPrepared}/{row.itemCount} items fully
                        prepared
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {row.fulfillmentId ? (
                          <Link
                            to={`/fulfillment/${row.fulfillmentId}`}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-sm font-medium transition-colors hover:bg-muted"
                          >
                            <Eye className="size-4" aria-hidden="true" />
                            View
                          </Link>
                        ) : (
                          canAccept && (
                            <Button
                              type="button"
                              onClick={() => setAccepting(row)}
                              className="h-8 px-2.5"
                            >
                              <ClipboardCheck
                                className="size-4"
                                aria-hidden="true"
                              />
                              Accept
                            </Button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog
        open={accepting !== null}
        onOpenChange={(open) => {
          if (!open) {
            setAccepting(null);
            acceptMutation.reset();
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Accept requisition?</DialogTitle>
            <DialogDescription>
              {accepting?.requisitionNumber} from{" "}
              {accepting?.requestingDepartmentName ?? "the requesting department"}.
              You will take responsibility for preparing and releasing the
              items. Acceptance does not deduct inventory.
            </DialogDescription>
          </DialogHeader>
          {acceptMutation.isError && (
            <p className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
              {getApiErrorMessage(
                acceptMutation.error,
                "Unable to accept the requisition.",
              )}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAccepting(null)}
              className="h-10 px-4"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (accepting) {
                  acceptMutation.mutate(accepting.requisitionId);
                }
              }}
              disabled={acceptMutation.isPending}
              className="h-10 px-4"
            >
              {acceptMutation.isPending && (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              )}
              Confirm acceptance
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
