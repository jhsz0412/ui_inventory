import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  LoaderCircle,
  PackageCheck,
  Pause,
  Play,
  RefreshCw,
  Send,
  Truck,
  XCircle,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";

import {
  acceptFulfillment,
  cancelFulfillment,
  holdFulfillment,
  issueFulfillment,
  prepareFulfillmentItem,
  receiveFulfillment,
  resumeFulfillment,
  verifyFulfillment,
} from "@/features/fulfillment/api/fulfillment-api";
import FulfillmentStatusBadge from "@/features/fulfillment/components/FulfillmentStatusBadge";
import {
  fulfillmentQueryKey,
  useFulfillment,
  useFulfillmentAvailability,
  useFulfillmentByRequisition,
  useFulfillmentStorageLocations,
  useFulfillmentWarehouses,
} from "@/features/fulfillment/hooks/use-fulfillment";
import { FULFILLMENT_PERMISSIONS } from "@/features/fulfillment/permissions";
import {
  formatEventType,
  formatFulfillmentStatus,
  type FulfillmentDetails,
  type FulfillmentItem,
  type FulfillmentIssuanceHistory,
} from "@/features/fulfillment/types/fulfillment";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { formatQuantity } from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { createDelivery } from "@/features/deliveries/api/delivery-api";
import { deliveriesQueryKey } from "@/features/deliveries/hooks/use-deliveries";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  "h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

function newRequestId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === "x" ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

type PageParams = {
  fulfillmentId?: string;
  requisitionId?: string;
};

export default function FulfillmentDetailsPage() {
  const { fulfillmentId, requisitionId } = useParams<PageParams>();
  const { hasPermission } = usePermissions();

  const byIdQuery = useFulfillment(fulfillmentId ?? null, !requisitionId);
  const byRequisitionQuery = useFulfillmentByRequisition(
    requisitionId ?? null,
    Boolean(requisitionId),
  );

  const activeQuery = requisitionId ? byRequisitionQuery : byIdQuery;
  const details = activeQuery.data;

  const [prepareItem, setPrepareItem] = useState<FulfillmentItem | null>(null);
  const [isVerifyOpen, setIsVerifyOpen] = useState(false);
  const [isIssueOpen, setIsIssueOpen] = useState(false);
  const [isReceiveOpen, setIsReceiveOpen] = useState(false);
  const [isHoldOpen, setIsHoldOpen] = useState(false);
  const [isDeliveryOpen, setIsDeliveryOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const queryClient = useQueryClient();

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: fulfillmentQueryKey });
  }

  function showSuccess(message: string) {
    setSuccessMessage(message);
    setActionError("");
    window.setTimeout(() => setSuccessMessage(""), 6000);
  }

  const acceptMutation = useMutation({
    mutationFn: (id: string) => acceptFulfillment(id),
    onSuccess: async (accepted) => {
      showSuccess(`Requisition ${accepted.requisitionNumber} accepted.`);
      await refresh();
    },
    onError: (error) =>
      setActionError(
        getApiErrorMessage(error, "Unable to accept the requisition."),
      ),
  });

  const verifyMutation = useMutation({
    mutationFn: () => verifyFulfillment(details!.fulfillmentId),
    onSuccess: async () => {
      setIsVerifyOpen(false);
      showSuccess("Prepared items verified. No stock was deducted.");
      await refresh();
    },
    onError: (error) =>
      setActionError(
        getApiErrorMessage(error, "Unable to verify the prepared items."),
      ),
  });

  const holdMutation = useMutation({
    mutationFn: (reason: string) =>
      holdFulfillment(details!.fulfillmentId, reason),
    onSuccess: async () => {
      setIsHoldOpen(false);
      showSuccess("Fulfillment placed on hold.");
      await refresh();
    },
    onError: (error) =>
      setActionError(
        getApiErrorMessage(error, "Unable to place the fulfillment on hold."),
      ),
  });

  const resumeMutation = useMutation({
    mutationFn: () => resumeFulfillment(details!.fulfillmentId),
    onSuccess: async () => {
      showSuccess("Fulfillment resumed.");
      await refresh();
    },
    onError: (error) =>
      setActionError(
        getApiErrorMessage(error, "Unable to resume the fulfillment."),
      ),
  });

  const cancelMutation = useMutation({
    mutationFn: () =>
      cancelFulfillment(details!.fulfillmentId, "Cancelled by processing."),
    onSuccess: async () => {
      showSuccess("Fulfillment cancelled.");
      await refresh();
    },
    onError: (error) =>
      setActionError(
        getApiErrorMessage(error, "Unable to cancel the fulfillment."),
      ),
  });

  if (activeQuery.isPending) {
    return (
      <section className="space-y-6">
        <Link
          to="/fulfillment"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back
        </Link>
        <div
          role="status"
          className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card p-12 text-sm text-muted-foreground"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Loading fulfillment...
        </div>
      </section>
    );
  }

  if (activeQuery.isError || !details) {
    const notAccepted =
      Boolean(requisitionId) &&
      activeQuery.error instanceof ApiError &&
      activeQuery.error.status === 404;
    const forbidden =
      activeQuery.error instanceof ApiError && activeQuery.error.status === 403;

    return (
      <section className="space-y-6">
        <Link
          to={requisitionId ? "/requisitions" : "/fulfillment"}
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back
        </Link>
        <div className="rounded-xl border border-border bg-card p-10 text-center">
          <p className="font-medium">
            {notAccepted
              ? "This requisition has not entered fulfillment yet"
              : forbidden
                ? "You do not have access to this fulfillment"
                : "Unable to load fulfillment"}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {notAccepted
              ? "Only fully approved requisitions can be accepted into centralized fulfillment."
              : getApiErrorMessage(
                  activeQuery.error,
                  "An unexpected error occurred.",
                )}
          </p>

          {notAccepted &&
            requisitionId &&
            hasPermission(FULFILLMENT_PERMISSIONS.accept) && (
              <Button
                type="button"
                onClick={() => acceptMutation.mutate(requisitionId)}
                disabled={acceptMutation.isPending}
                className="mt-4 h-10 px-4"
              >
                {acceptMutation.isPending && (
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                )}
                Accept requisition
              </Button>
            )}

          {actionError && (
            <p className="mt-3 text-sm text-red-600 dark:text-red-400">
              {actionError}
            </p>
          )}
        </div>
      </section>
    );
  }

  const canPrepare = hasPermission(FULFILLMENT_PERMISSIONS.prepare);
  const canVerify = hasPermission(FULFILLMENT_PERMISSIONS.verify);
  const canIssue = hasPermission(FULFILLMENT_PERMISSIONS.issue);
  const canReceive = hasPermission(FULFILLMENT_PERMISSIONS.receive);
  const canAccept = hasPermission(FULFILLMENT_PERMISSIONS.accept);

  const isClosed = ["Completed", "Cancelled", "OnHold"].includes(
    details.fulfillmentStatus,
  );
  const hasPreparedNotIssued = details.items.some(
    (item) => item.preparedNotIssuedQuantity > 0,
  );
  const hasUnissued = details.items.some(
    (item) => item.preparedNotIssuedQuantity > 0,
  );
  const hasOutstandingToReceive = details.items.some(
    (item) => item.outstandingToReceiveQuantity > 0,
  );
  const hasIssued = details.items.some((item) => item.issuedQuantity > 0);
  const canReceiveNow =
    canReceive &&
    details.fulfillmentStatus !== "Completed" &&
    details.fulfillmentStatus !== "Cancelled" &&
    hasOutstandingToReceive;
  const canSeeAll =
    details.fulfillmentStatus !== "Cancelled" &&
    details.fulfillmentStatus !== "Completed";

  return (
    <section className="space-y-6">
      <Link
        to="/fulfillment"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to fulfillment queue
      </Link>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">FULFILLMENT</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">
              {details.requisitionNumber}
            </h1>
            <FulfillmentStatusBadge status={details.fulfillmentStatus} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {details.requestingDepartmentName ?? "Requesting department"} ·{" "}
            {details.requestedByEmployeeName ?? "Requester"} · Final approval{" "}
            {formatDateTime(details.finalApprovedAtUtc)}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => void activeQuery.refetch()}
          disabled={activeQuery.isFetching}
          className="h-10 px-4"
        >
          <RefreshCw
            className={cn("size-4", activeQuery.isFetching && "animate-spin")}
            aria-hidden="true"
          />
          Refresh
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

      {actionError && (
        <div
          role="alert"
          className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400"
        >
          {actionError}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <InfoCard
          label="Requesting department"
          value={details.requestingDepartmentName ?? "—"}
        />
        <InfoCard
          label="Requested by"
          value={details.requestedByEmployeeName ?? "—"}
        />
        <InfoCard
          label="Accepted by"
          value={details.acceptedByEmployeeName ?? "—"}
          hint={formatDateTime(details.acceptedAtUtc)}
        />
        <InfoCard
          label="Verified"
          value={details.isVerified ? "Verified" : "Not yet verified"}
          hint={
            details.verifiedAtUtc
              ? formatDateTime(details.verifiedAtUtc)
              : undefined
          }
        />
      </div>

      <div className="rounded-xl border border-border bg-card p-4">
        <h2 className="font-semibold">Original requisition information</h2>
        <div className="mt-3 grid gap-3 text-sm md:grid-cols-2">
          <div>
            <p className="text-xs uppercase text-muted-foreground">Purpose</p>
            <p className="mt-1">{details.purpose || "—"}</p>
          </div>
          <div>
            <p className="text-xs uppercase text-muted-foreground">
              Requested on
            </p>
            <p className="mt-1">{formatDateTime(details.requestedAtUtc)}</p>
          </div>
        </div>

        <h3 className="mt-5 text-sm font-semibold">Approval history</h3>
        {details.approval.steps.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">
            No approval steps were recorded.
          </p>
        ) : (
          <ol className="mt-2 space-y-2 text-sm">
            {details.approval.steps.map((step) => (
              <li
                key={step.sequenceOrder}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-2.5"
              >
                <span>
                  Step {step.sequenceOrder}:{" "}
                  {step.approverEmployeeName ?? "Approver"}{" "}
                  <span className="text-muted-foreground">· {step.status}</span>
                </span>
                <span className="text-xs text-muted-foreground">
                  {step.actedAtUtc
                    ? formatDateTime(step.actedAtUtc)
                    : "Pending"}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
          <div>
            <h2 className="font-semibold">Items and quantities</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Preparation and verification never deduct inventory. Only formal
              issuance deducts stock through the warehouse issuance record.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {canPrepare && !isClosed && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsHoldOpen(true)}
                className="h-9 px-3"
              >
                <Pause className="size-4" aria-hidden="true" />
                Hold
              </Button>
            )}
            {canPrepare && details.fulfillmentStatus === "OnHold" && (
              <Button
                type="button"
                variant="outline"
                onClick={() => resumeMutation.mutate()}
                disabled={resumeMutation.isPending}
                className="h-9 px-3"
              >
                <Play className="size-4" aria-hidden="true" />
                Resume
              </Button>
            )}
            {canVerify && !isClosed && hasPreparedNotIssued && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsVerifyOpen(true)}
                className="h-9 px-3"
              >
                <CheckCircle2 className="size-4" aria-hidden="true" />
                Verify prepared items
              </Button>
            )}
            {canIssue && !isClosed && hasUnissued && (
              <Button
                type="button"
                onClick={() => setIsIssueOpen(true)}
                disabled={!details.isVerified}
                className="h-9 px-3"
              >
                <Send className="size-4" aria-hidden="true" />
                Issue inventory
              </Button>
            )}
            {canReceiveNow && (
              <Button
                type="button"
                onClick={() => setIsReceiveOpen(true)}
                className="h-9 px-3"
              >
                <PackageCheck className="size-4" aria-hidden="true" />
                Confirm receipt
              </Button>
            )}
            {canIssue && hasIssued && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDeliveryOpen(true)}
                className="h-9 px-3"
              >
                <Truck className="size-4" aria-hidden="true" />
                Create delivery
              </Button>
            )}
            {canAccept && canSeeAll && !hasIssued && !isClosed && (
              <Button
                type="button"
                variant="outline"
                onClick={() => cancelMutation.mutate()}
                disabled={cancelMutation.isPending}
                className="h-9 px-3"
              >
                <XCircle className="size-4" aria-hidden="true" />
                Cancel fulfillment
              </Button>
            )}
          </div>
        </div>

        {details.fulfillmentStatus === "OnHold" && details.holdReason && (
          <div className="border-b border-border bg-orange-500/10 p-3 text-sm text-orange-700 dark:text-orange-400">
            On hold: {details.holdReason}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3 font-medium">Item</th>
                <th className="px-4 py-3 font-medium">Approved</th>
                <th className="px-4 py-3 font-medium">Available</th>
                <th className="px-4 py-3 font-medium">Prepared</th>
                <th className="px-4 py-3 font-medium">Issued</th>
                <th className="px-4 py-3 font-medium">Received</th>
                <th className="px-4 py-3 font-medium">Outstanding</th>
                <th className="px-4 py-3 font-medium">Warehouse / location</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {details.items.map((item) => (
                <tr key={item.fulfillmentItemId} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-medium">
                      {item.itemName ?? "Inventory item"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.stockNumber ?? "—"} · {item.unitOfMeasure ?? "—"}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {formatQuantity(item.approvedQuantity)}
                  </td>
                  <td className="px-4 py-3">
                    {formatQuantity(item.availableQuantity)}
                  </td>
                  <td className="px-4 py-3">
                    {formatQuantity(item.preparedQuantity)}
                    <p className="text-xs text-muted-foreground">
                      {formatQuantity(item.remainingToPrepareQuantity)} left to
                      prepare
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {formatQuantity(item.issuedQuantity)}
                  </td>
                  <td className="px-4 py-3">
                    {formatQuantity(item.receivedQuantity)}
                  </td>
                  <td className="px-4 py-3">
                    {formatQuantity(item.outstandingQuantity)}
                    <p className="text-xs text-muted-foreground">
                      {formatQuantity(item.outstandingToReceiveQuantity)} to
                      receive
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {item.warehouseName ? (
                      <>
                        <p>{item.warehouseName}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.storageLocationCode} —{" "}
                          {item.storageLocationName}
                        </p>
                      </>
                    ) : (
                      <span className="text-muted-foreground">
                        Not selected
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {canPrepare &&
                      !isClosed &&
                      item.remainingToPrepareQuantity > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setPrepareItem(item)}
                          className="h-8 px-2.5"
                        >
                          <ClipboardCheck
                            className="size-4"
                            aria-hidden="true"
                          />
                          {item.preparedQuantity > 0
                            ? "Prepare more"
                            : "Prepare"}
                        </Button>
                      )}
                    {canPrepare &&
                      item.preparedQuantity < item.approvedQuantity &&
                      item.remainingToPrepareQuantity > 0 && (
                        <p className="mt-1 max-w-40 text-right text-xs text-amber-600 dark:text-amber-400">
                          Shortage:{" "}
                          {formatQuantity(item.remainingToPrepareQuantity)}
                        </p>
                      )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card">
          <div className="border-b border-border p-4">
            <h2 className="font-semibold">Formal issuance history</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Each record is a warehouse issuance that deducted stock.
            </p>
          </div>
          {details.issuances.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              No inventory has been formally issued yet.
            </p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {details.issuances.map((issuance) => (
                <li key={issuance.issuanceId} className="p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">
                      {issuance.issuanceNumber}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {issuance.status} · {formatDateTime(issuance.issuedAtUtc)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {issuance.lines
                      .map((line) => formatQuantity(line.quantityIssued))
                      .join(", ")}{" "}
                    total quantity across {issuance.lines.length} line
                    {issuance.lines.length === 1 ? "" : "s"}
                  </p>
                  {issuance.remarks && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {issuance.remarks}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card">
          <div className="border-b border-border p-4">
            <h2 className="font-semibold">Activity and audit history</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Every fulfillment action is recorded.
            </p>
          </div>
          <ol className="divide-y divide-border text-sm">
            {details.events.map((event) => (
              <li key={event.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">
                    {formatEventType(event.eventType)}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {formatDateTime(event.occurredAtUtc)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {event.employeeName ?? "Employee"}
                  {event.previousQuantity !== null || event.newQuantity !== null
                    ? ` · ${event.previousQuantity ?? "—"} → ${event.newQuantity ?? "—"}`
                    : ""}
                  {event.referenceNumber
                    ? ` · Ref ${event.referenceNumber}`
                    : ""}
                </p>
                {event.remarks && (
                  <p className="mt-1 text-xs">{event.remarks}</p>
                )}
              </li>
            ))}
          </ol>
        </div>
      </div>

      {prepareItem && (
        <PrepareItemDialog
          details={details}
          item={prepareItem}
          onClose={() => setPrepareItem(null)}
          onSuccess={async (message) => {
            setPrepareItem(null);
            showSuccess(message);
            await refresh();
          }}
        />
      )}

      <Dialog open={isVerifyOpen} onOpenChange={setIsVerifyOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Verify prepared items?</DialogTitle>
            <DialogDescription>
              Verification confirms the prepared quantities and storage
              locations. It does not deduct inventory.
            </DialogDescription>
          </DialogHeader>
          {verifyMutation.isError && (
            <p className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
              {getApiErrorMessage(
                verifyMutation.error,
                "Unable to verify the prepared items.",
              )}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsVerifyOpen(false)}
              className="h-10 px-4"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => verifyMutation.mutate()}
              disabled={verifyMutation.isPending}
              className="h-10 px-4"
            >
              {verifyMutation.isPending && (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              )}
              Confirm verification
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {isIssueOpen && (
        <IssueDialog
          details={details}
          onClose={() => setIsIssueOpen(false)}
          onSuccess={async (message) => {
            setIsIssueOpen(false);
            showSuccess(message);
            await refresh();
          }}
        />
      )}

      {isReceiveOpen && (
        <ReceiveDialog
          details={details}
          onClose={() => setIsReceiveOpen(false)}
          onSuccess={async (message) => {
            setIsReceiveOpen(false);
            showSuccess(message);
            await refresh();
          }}
        />
      )}

      {isHoldOpen && (
        <Dialog open onOpenChange={(open) => !open && setIsHoldOpen(false)}>
          <HoldDialogBody
            isPending={holdMutation.isPending}
            error={
              holdMutation.isError
                ? getApiErrorMessage(
                    holdMutation.error,
                    "Unable to place on hold.",
                  )
                : ""
            }
            onCancel={() => setIsHoldOpen(false)}
            onConfirm={(reason) => holdMutation.mutate(reason)}
          />
        </Dialog>
      )}

      {isDeliveryOpen && (
        <CreateLinkedDeliveryDialog
          details={details}
          onClose={() => setIsDeliveryOpen(false)}
          onSuccess={async (message) => {
            setIsDeliveryOpen(false);
            showSuccess(message);
            await queryClient.invalidateQueries({
              queryKey: deliveriesQueryKey,
            });
          }}
        />
      )}
    </section>
  );
}

function InfoCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs uppercase text-muted-foreground">{label}</p>
      <p className="mt-1 font-medium">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function HoldDialogBody({
  isPending,
  error,
  onCancel,
  onConfirm,
}: {
  isPending: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Place fulfillment on hold</DialogTitle>
        <DialogDescription>
          Preparation and issuance are blocked until the hold is resumed.
        </DialogDescription>
      </DialogHeader>
      <div className="space-y-2">
        <Label htmlFor="hold-reason">Reason</Label>
        <Input
          id="hold-reason"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          placeholder="Example: waiting for stock arrival"
        />
      </div>
      {error && (
        <p className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      )}
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          className="h-10 px-4"
        >
          Cancel
        </Button>
        <Button
          type="button"
          onClick={() => onConfirm(reason.trim())}
          disabled={isPending || !reason.trim()}
          className="h-10 px-4"
        >
          {isPending && (
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          )}
          Place on hold
        </Button>
      </DialogFooter>
    </DialogContent>
  );
}

function PrepareItemDialog({
  details,
  item,
  onClose,
  onSuccess,
}: {
  details: FulfillmentDetails;
  item: FulfillmentItem;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const warehousesQuery = useFulfillmentWarehouses();
  const availabilityQuery = useFulfillmentAvailability(item.inventoryItemId);
  const [warehouseId, setWarehouseId] = useState(item.warehouseId ?? "");
  const [locationId, setLocationId] = useState(item.storageLocationId ?? "");
  const [quantity, setQuantity] = useState("");
  const [remarks, setRemarks] = useState("");

  const locationsQuery = useFulfillmentStorageLocations(warehouseId || null);

  const mutation = useMutation({
    mutationFn: () =>
      prepareFulfillmentItem(details.fulfillmentId, item.requisitionItemId, {
        warehouseId,
        storageLocationId: locationId,
        quantity: Number(quantity),
        remarks: remarks.trim() || null,
      }),
    onSuccess: (updated) => {
      const updatedItem = updated.items.find(
        (candidate) => candidate.requisitionItemId === item.requisitionItemId,
      );
      onSuccess(
        `Prepared ${formatQuantity(Number(quantity))} ${
          item.unitOfMeasure ?? ""
        }. Total prepared: ${formatQuantity(
          updatedItem?.preparedQuantity ?? 0,
        )}. Stock was not deducted.`.trim(),
      );
    },
  });

  const locations = (locationsQuery.data ?? []).filter(
    (location) => location.isActive,
  );

  const selectedLocationBalance = useMemo(() => {
    const balance = availabilityQuery.data?.locations.find(
      (entry) => entry.storageLocationId === locationId,
    );
    return balance?.quantityOnHand ?? 0;
  }, [availabilityQuery.data, locationId]);

  const remaining = item.remainingToPrepareQuantity;
  const entered = Number(quantity);
  const exceedsRemaining = !Number.isNaN(entered) && entered > remaining;
  const exceedsStock =
    !Number.isNaN(entered) && entered > selectedLocationBalance;
  const invalid =
    !warehouseId ||
    !locationId ||
    Number.isNaN(entered) ||
    entered <= 0 ||
    exceedsRemaining ||
    exceedsStock;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Prepare item</DialogTitle>
          <DialogDescription>
            {item.itemName ?? "Inventory item"} ({item.stockNumber ?? "—"}).
            Preparation records operational readiness only. Inventory stock is
            not deducted until formal issuance.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <p className="text-xs uppercase text-muted-foreground">Approved</p>
            <p className="mt-1 font-medium">
              {formatQuantity(item.approvedQuantity)} {item.unitOfMeasure}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase text-muted-foreground">Prepared</p>
            <p className="mt-1 font-medium">
              {formatQuantity(item.preparedQuantity)}
            </p>
          </div>
          <div>
            <p className="text-xs uppercase text-muted-foreground">
              Remaining to prepare
            </p>
            <p className="mt-1 font-medium">{formatQuantity(remaining)}</p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="prepare-warehouse">Warehouse</Label>
          <select
            id="prepare-warehouse"
            value={warehouseId}
            onChange={(event) => {
              setWarehouseId(event.target.value);
              setLocationId("");
            }}
            className={selectClassName}
          >
            <option value="">Select warehouse</option>
            {(warehousesQuery.data ?? [])
              .filter((warehouse) => warehouse.isActive)
              .map((warehouse) => (
                <option
                  key={warehouse.warehouseId}
                  value={warehouse.warehouseId}
                >
                  {warehouse.code} — {warehouse.name}
                </option>
              ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="prepare-location">Storage location</Label>
          <select
            id="prepare-location"
            value={locationId}
            onChange={(event) => setLocationId(event.target.value)}
            disabled={!warehouseId}
            className={selectClassName}
          >
            <option value="">Select storage location</option>
            {locations.map((location) => {
              const balance =
                availabilityQuery.data?.locations.find(
                  (entry) =>
                    entry.storageLocationId === location.storageLocationId,
                )?.quantityOnHand ?? 0;

              return (
                <option
                  key={location.storageLocationId}
                  value={location.storageLocationId}
                >
                  {location.code} — {location.name} (available{" "}
                  {formatQuantity(balance)})
                </option>
              );
            })}
          </select>
          {availabilityQuery.isSuccess && (
            <p className="text-xs text-muted-foreground">
              Total available stock for this item:{" "}
              {formatQuantity(availabilityQuery.data.totalAvailable)}
              {locationId
                ? ` · selected location: ${formatQuantity(selectedLocationBalance)}`
                : ""}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="prepare-quantity">Quantity to prepare</Label>
          <Input
            id="prepare-quantity"
            type="number"
            min="0"
            step="0.0001"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            placeholder={`Up to ${remaining}`}
          />
          {exceedsRemaining && (
            <p className="text-xs text-red-600 dark:text-red-400">
              Quantity cannot exceed the remaining approved quantity.
            </p>
          )}
          {exceedsStock && (
            <p className="text-xs text-red-600 dark:text-red-400">
              Quantity cannot exceed the available stock at the selected
              location.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="prepare-remarks">Remarks (optional)</Label>
          <Input
            id="prepare-remarks"
            value={remarks}
            onChange={(event) => setRemarks(event.target.value)}
            placeholder="Shortage observation or handling note"
          />
        </div>

        {mutation.isError && (
          <p className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
            {getApiErrorMessage(mutation.error, "Unable to save preparation.")}
          </p>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={invalid || mutation.isPending}
            className="h-10 px-4"
          >
            {mutation.isPending && (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            )}
            Save preparation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function IssueDialog({
  details,
  onClose,
  onSuccess,
}: {
  details: FulfillmentDetails;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const issuableItems = details.items.filter(
    (item) => item.preparedNotIssuedQuantity > 0,
  );
  const [quantities, setQuantities] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      issuableItems.map((item) => [
        item.requisitionItemId,
        String(item.preparedNotIssuedQuantity),
      ]),
    ),
  );
  const [remarks, setRemarks] = useState("");
  const [requestId] = useState(newRequestId);

  const lines = issuableItems
    .map((item) => ({
      item,
      quantity: Number(quantities[item.requisitionItemId] ?? "0"),
    }))
    .filter((line) => line.quantity > 0);

  const invalid =
    lines.length === 0 ||
    lines.some(
      (line) =>
        Number.isNaN(line.quantity) ||
        line.quantity > line.item.preparedNotIssuedQuantity,
    );

  const mutation = useMutation({
    mutationFn: () =>
      issueFulfillment(details.fulfillmentId, {
        requestId,
        remarks: remarks.trim() || null,
        items: lines.map((line) => ({
          requisitionItemId: line.item.requisitionItemId,
          quantityIssued: line.quantity,
        })),
      }),
    onSuccess: (updated) => {
      const latest = updated.issuances[updated.issuances.length - 1];
      onSuccess(
        `Inventory formally issued${
          latest ? ` on ${latest.issuanceNumber}` : ""
        }. Stock was deducted for the issued quantities only.`,
      );
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Issue inventory</DialogTitle>
          <DialogDescription>
            Formal issuance creates a warehouse issuance document and deducts
            only the issued quantities from inventory. This action cannot be
            undone by repeating the same request.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {issuableItems.map((item) => (
            <div
              key={item.fulfillmentItemId}
              className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_140px] sm:items-center"
            >
              <div>
                <p className="text-sm font-medium">
                  {item.itemName ?? "Inventory item"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Verified waiting:{" "}
                  {formatQuantity(item.preparedNotIssuedQuantity)}{" "}
                  {item.unitOfMeasure} · {item.warehouseName ?? "Warehouse"} /{" "}
                  {item.storageLocationCode ?? "Location"}
                </p>
              </div>
              <Input
                type="number"
                min="0"
                step="0.0001"
                max={item.preparedNotIssuedQuantity}
                value={quantities[item.requisitionItemId] ?? ""}
                onChange={(event) =>
                  setQuantities((previous) => ({
                    ...previous,
                    [item.requisitionItemId]: event.target.value,
                  }))
                }
                aria-label={`Quantity to issue for ${item.itemName ?? "item"}`}
              />
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <Label htmlFor="issue-remarks">Remarks (optional)</Label>
          <Input
            id="issue-remarks"
            value={remarks}
            onChange={(event) => setRemarks(event.target.value)}
            placeholder="Issuance remarks"
          />
        </div>

        {mutation.isError && (
          <p className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
            {getApiErrorMessage(mutation.error, "Unable to issue inventory.")}
          </p>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={invalid || mutation.isPending}
            className="h-10 px-4"
          >
            {mutation.isPending && (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            )}
            Confirm formal issuance
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReceiveDialog({
  details,
  onClose,
  onSuccess,
}: {
  details: FulfillmentDetails;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const receivableItems = details.items.filter(
    (item) => item.outstandingToReceiveQuantity > 0,
  );
  const [quantities, setQuantities] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      receivableItems.map((item) => [
        item.requisitionItemId,
        String(item.outstandingToReceiveQuantity),
      ]),
    ),
  );
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [remarks, setRemarks] = useState("");
  const [requestId] = useState(newRequestId);

  const lines = receivableItems
    .map((item) => ({
      item,
      quantity: Number(quantities[item.requisitionItemId] ?? "0"),
    }))
    .filter((line) => line.quantity > 0);

  const invalid =
    lines.length === 0 ||
    lines.some(
      (line) =>
        Number.isNaN(line.quantity) ||
        line.quantity > line.item.outstandingToReceiveQuantity,
    );

  const mutation = useMutation({
    mutationFn: () =>
      receiveFulfillment(details.fulfillmentId, {
        requestId,
        remarks: remarks.trim() || null,
        items: lines.map((line) => ({
          requisitionItemId: line.item.requisitionItemId,
          quantityReceived: line.quantity,
          discrepancyNotes: notes[line.item.requisitionItemId]?.trim() || null,
        })),
      }),
    onSuccess: (updated) => {
      onSuccess(
        updated.fulfillmentStatus === "Completed"
          ? "Receipt confirmed. Fulfillment is complete."
          : `Receipt confirmed. Status: ${formatFulfillmentStatus(
              updated.fulfillmentStatus,
            )}. Remaining quantities stay outstanding.`,
      );
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Confirm received quantities</DialogTitle>
          <DialogDescription>
            Enter the quantities actually received by the requesting department.
            Received quantities cannot exceed the issued quantities.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {receivableItems.map((item) => (
            <div
              key={item.fulfillmentItemId}
              className="space-y-2 rounded-md border border-border p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="font-medium">
                  {item.itemName ?? "Inventory item"}
                </span>
                <span className="text-xs text-muted-foreground">
                  Issued {formatQuantity(item.issuedQuantity)} · Received{" "}
                  {formatQuantity(item.receivedQuantity)}
                </span>
              </div>
              <Input
                type="number"
                min="0"
                step="0.0001"
                max={item.outstandingToReceiveQuantity}
                value={quantities[item.requisitionItemId] ?? ""}
                onChange={(event) =>
                  setQuantities((previous) => ({
                    ...previous,
                    [item.requisitionItemId]: event.target.value,
                  }))
                }
                aria-label={`Quantity received for ${item.itemName ?? "item"}`}
              />
              <Input
                value={notes[item.requisitionItemId] ?? ""}
                onChange={(event) =>
                  setNotes((previous) => ({
                    ...previous,
                    [item.requisitionItemId]: event.target.value,
                  }))
                }
                placeholder="Discrepancy notes (optional)"
              />
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <Label htmlFor="receive-remarks">Remarks (optional)</Label>
          <Input
            id="receive-remarks"
            value={remarks}
            onChange={(event) => setRemarks(event.target.value)}
            placeholder="Receiving remarks"
          />
        </div>

        {mutation.isError && (
          <p className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
            {getApiErrorMessage(mutation.error, "Unable to confirm receipt.")}
          </p>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={invalid || mutation.isPending}
            className="h-10 px-4"
          >
            {mutation.isPending && (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            )}
            Confirm receipt
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CreateLinkedDeliveryDialog({
  details,
  onClose,
  onSuccess,
}: {
  details: FulfillmentDetails;
  onClose: () => void;
  onSuccess: (message: string) => void;
}) {
  const { user } = useAuth();
  const [issuanceId, setIssuanceId] = useState(
    details.issuances[details.issuances.length - 1]?.issuanceId ?? "",
  );
  const [remarks, setRemarks] = useState("");

  const issuance: FulfillmentIssuanceHistory | undefined =
    details.issuances.find((candidate) => candidate.issuanceId === issuanceId);

  const mutation = useMutation({
    mutationFn: () => {
      if (!issuance || !user?.employeeId) {
        throw new Error("Missing issuance or employee.");
      }

      return createDelivery({
        requisitionId: details.requisitionId,
        issuanceId: issuance.issuanceId,
        preparedByEmployeeId: user.employeeId,
        remarks: remarks.trim() || null,
        items: issuance.lines.map((line) => ({
          inventoryItemId: line.inventoryItemId,
          storageLocationId: line.storageLocationId,
          quantityPrepared: line.quantityIssued,
        })),
      });
    },
    onSuccess: (delivery) =>
      onSuccess(
        `Delivery ${delivery.deliveryNumber} prepared from issuance ${issuance?.issuanceNumber}. Dispatch will not deduct stock again.`,
      ),
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create delivery from issuance</DialogTitle>
          <DialogDescription>
            The delivery is linked to the selected issuance document. Its
            quantities are the formally issued quantities, so dispatch does not
            deduct inventory a second time.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="delivery-issuance">Issuance document</Label>
          <select
            id="delivery-issuance"
            value={issuanceId}
            onChange={(event) => setIssuanceId(event.target.value)}
            className={selectClassName}
          >
            {details.issuances.map((candidate) => (
              <option key={candidate.issuanceId} value={candidate.issuanceId}>
                {candidate.issuanceNumber} —{" "}
                {formatDateTime(candidate.issuedAtUtc)}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <Label htmlFor="delivery-remarks">Remarks (optional)</Label>
          <Input
            id="delivery-remarks"
            value={remarks}
            onChange={(event) => setRemarks(event.target.value)}
            placeholder="Delivery remarks"
          />
        </div>

        {mutation.isError && (
          <p className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
            {getApiErrorMessage(
              mutation.error,
              "Unable to create the delivery.",
            )}
          </p>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => mutation.mutate()}
            disabled={!issuanceId || mutation.isPending}
            className="h-10 px-4"
          >
            {mutation.isPending && (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            )}
            Create delivery
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
