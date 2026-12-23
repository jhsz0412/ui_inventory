import { useMemo, useState, type ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  CircleAlert,
  ClipboardCheck,
  ClipboardList,
  FileText,
  LoaderCircle,
  Package,
  PackageCheck,
  Pause,
  Play,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";

import {
  acceptFulfillment,
  allocateFulfillmentItem,
  createFulfillmentPackage,
  holdFulfillment,
  issueFulfillment,
  prepareFulfillmentItem,
  resumeFulfillment,
  verifyFulfillment,
} from "@/features/fulfillment/api/fulfillment-api";
import FulfillmentStatusBadge from "@/features/fulfillment/components/FulfillmentStatusBadge";
import {
  fulfillmentQueryKey,
  useFulfillment,
  useFulfillmentAvailability,
  useFulfillmentPackingDocument,
  useFulfillmentPickingDocument,
  useFulfillmentQueue,
  useFulfillmentStorageLocations,
  useFulfillmentWarehouses,
} from "@/features/fulfillment/hooks/use-fulfillment";
import { FULFILLMENT_PERMISSIONS } from "@/features/fulfillment/permissions";
import {
  type FulfillmentDetails,
  type FulfillmentItem,
  type FulfillmentPackingDocument,
  type FulfillmentPickingDocument,
  type FulfillmentQueueItem,
} from "@/features/fulfillment/types/fulfillment";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { formatQuantity } from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { ApiError } from "@/services/api-error";
import StatCard from "@/features/organization/shared/components/StatCard";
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
  "h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-colors focus-visible:border-border focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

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

function departmentLabel(row: FulfillmentQueueItem): string {
  const name = row.requestingDepartmentName ?? "Unnamed department";
  return row.requestingDepartmentCode
    ? `${name} (${row.requestingDepartmentCode})`
    : name;
}

function isClosedStatus(status: string): boolean {
  return ["Completed", "Cancelled"].includes(status);
}

export default function FulfillmentProcessingPage() {
  const { hasPermission } = usePermissions();
  const canAccept = hasPermission(FULFILLMENT_PERMISSIONS.accept);
  const queryClient = useQueryClient();
  const queueQuery = useFulfillmentQueue();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [queueSearch, setQueueSearch] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [actionError, setActionError] = useState("");

  const queue = useMemo(() => queueQuery.data ?? [], [queueQuery.data]);

  const filteredQueue = useMemo(() => {
    const query = queueSearch.trim().toLowerCase();
    if (!query) return queue;

    return queue.filter(
      (row) =>
        row.requisitionNumber.toLowerCase().includes(query) ||
        departmentLabel(row).toLowerCase().includes(query),
    );
  }, [queue, queueSearch]);

  const pendingAcceptanceCount = useMemo(
    () => queue.filter((row) => !row.fulfillmentId).length,
    [queue],
  );
  const inProgressCount = useMemo(
    () =>
      queue.filter(
        (row) => Boolean(row.fulfillmentId) && !isClosedStatus(row.fulfillmentStatus),
      ).length,
    [queue],
  );
  const onHoldCount = useMemo(
    () =>
      queue.filter(
        (row) =>
          Boolean(row.fulfillmentId) && row.fulfillmentStatus === "OnHold",
      ).length,
    [queue],
  );

  const effectiveSelectedRequisitionId = useMemo(() => {
    if (queue.length === 0) return null;
    if (selectedId && queue.some((row) => row.requisitionId === selectedId)) {
      return selectedId;
    }
    return queue[0].requisitionId;
  }, [queue, selectedId]);

  const selectedQueueItem = useMemo(
    () =>
      queue.find(
        (row) => row.requisitionId === effectiveSelectedRequisitionId,
      ) ?? null,
    [queue, effectiveSelectedRequisitionId],
  );

  const detailsQuery = useFulfillment(
    selectedQueueItem?.fulfillmentId ?? null,
    Boolean(selectedQueueItem?.fulfillmentId),
  );

  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: fulfillmentQueryKey });
  }

  function showSuccess(message: string) {
    setSuccessMessage(message);
    setActionError("");
    window.setTimeout(() => setSuccessMessage(""), 6000);
  }

  const acceptMutation = useMutation({
    mutationFn: (requisitionId: string) => acceptFulfillment(requisitionId),
    onSuccess: async (accepted) => {
      setSelectedId(accepted.requisitionId);
      showSuccess(`Requisition ${accepted.requisitionNumber} accepted.`);
      await refresh();
    },
    onError: (error) =>
      setActionError(
        getApiErrorMessage(error, "Unable to accept the requisition."),
      ),
  });

  if (queueQuery.isPending) {
    return (
      <PageShell>
        <div
          role="status"
          className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card p-12 text-sm text-muted-foreground"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Loading fulfillment processing queue...
        </div>
      </PageShell>
    );
  }

  if (queueQuery.isError) {
    const forbidden =
      queueQuery.error instanceof ApiError && queueQuery.error.status === 403;

    return (
      <PageShell>
        <div className="rounded-xl border border-border bg-card p-10 text-center">
          <p className="font-medium">
            {forbidden
              ? "You do not have processing department access"
              : "Unable to load the processing queue"}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {forbidden
              ? "Only the designated processing department and the System Administrator can access operational fulfillment."
              : getApiErrorMessage(
                  queueQuery.error,
                  "An unexpected error occurred.",
                )}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => queueQuery.refetch()}
            className="mt-4 h-10 px-4"
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      </PageShell>
    );
  }

  if (queue.length === 0) {
    return (
      <PageShell>
        <div className="rounded-xl border border-border bg-card px-6 py-14 text-center">
          <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <PackageCheck className="size-5" aria-hidden="true" />
          </span>
          <p className="font-medium">No requisitions are waiting for processing</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            Fully approved requisitions appear here for allocation, picking,
            packing, verification, and formal issuance.
          </p>
          <Link
            to="/fulfillment"
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Fulfillment Queue
          </Link>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell>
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
          className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active requisitions" value={queue.length} icon={ClipboardList} />
        <StatCard
          label="Waiting acceptance"
          value={pendingAcceptanceCount}
          icon={Package}
          valueClassName={pendingAcceptanceCount > 0 ? "text-amber-700 dark:text-amber-400" : undefined}
        />
        <StatCard
          label="In progress"
          value={inProgressCount}
          icon={PackageCheck}
          valueClassName="text-primary"
        />
        <StatCard
          label="On hold"
          value={onHoldCount}
          icon={Pause}
          valueClassName={onHoldCount > 0 ? "text-orange-700 dark:text-orange-400" : "text-muted-foreground"}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="h-fit rounded-xl border border-border bg-card">
          <div className="space-y-3 border-b border-border p-4">
            <div>
              <h2 className="font-semibold">Active requisitions</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Select a requisition to process.
              </p>
            </div>
            <div className="relative">
              <label htmlFor="fulfillment-queue-search" className="sr-only">
                Search requisitions in processing queue
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="fulfillment-queue-search"
                type="search"
                value={queueSearch}
                onChange={(event) => setQueueSearch(event.target.value)}
                placeholder="Search number or department..."
                className="h-10 pl-9"
              />
            </div>
          </div>
          {filteredQueue.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-foreground">
              <p className="font-medium text-foreground">
                No requisitions match your search
              </p>
              <p className="mt-1">Try a different requisition number or department.</p>
              <Button
                type="button"
                variant="outline"
                onClick={() => setQueueSearch("")}
                className="mt-4 h-9 px-3"
              >
                Clear search
              </Button>
            </div>
          ) : (
            <ul className="max-h-[calc(100vh-18rem)] divide-y divide-border overflow-y-auto">
              {filteredQueue.map((row) => {
                const isSelected =
                  row.requisitionId === effectiveSelectedRequisitionId;
                const progressPercent =
                  row.totalApprovedQuantity > 0
                    ? Math.min(
                        100,
                        Math.max(
                          0,
                          (row.totalPreparedQuantity /
                            row.totalApprovedQuantity) *
                            100,
                        ),
                      )
                    : 0;

                return (
                  <li key={row.requisitionId}>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        setSelectedId(row.requisitionId);
                        setActionError("");
                      }}
                      className={cn(
                        "w-full space-y-3 border-l-2 border-transparent p-4 text-left transition-colors hover:bg-muted/50",
                        isSelected && "border-primary bg-primary/5",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <ClipboardList className="size-4" aria-hidden="true" />
                          </span>
                          <span className="truncate text-sm font-semibold">
                            {row.requisitionNumber}
                          </span>
                        </div>
                        <FulfillmentStatusBadge status={row.fulfillmentStatus} />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {departmentLabel(row)}
                      </p>
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                          <span>
                            {row.itemsFullyPrepared}/{row.itemCount} items prepared
                          </span>
                          <span className="tabular-nums">
                            {formatQuantity(row.totalPreparedQuantity)} /{" "}
                            {formatQuantity(row.totalApprovedQuantity)}
                          </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${progressPercent}%` }}
                          />
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="min-w-0 space-y-4">
          {selectedQueueItem && !selectedQueueItem.fulfillmentId && (
            <div className="rounded-xl border border-border bg-card p-8 text-center">
              <p className="font-medium">
                {selectedQueueItem.requisitionNumber} has not been accepted yet
              </p>
              <p className="mt-2 text-sm text-muted-foreground">
                Accept the fully approved requisition before starting
                allocation and preparation.
              </p>
              {canAccept && (
                <Button
                  type="button"
                  onClick={() =>
                    acceptMutation.mutate(selectedQueueItem.requisitionId)
                  }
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
            </div>
          )}

          {selectedQueueItem?.fulfillmentId && detailsQuery.isPending && (
            <div
              role="status"
              className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card p-12 text-sm text-muted-foreground"
            >
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
              Loading fulfillment details...
            </div>
          )}

          {selectedQueueItem?.fulfillmentId && detailsQuery.isError && (
            <div className="rounded-xl border border-border bg-card p-8 text-center">
              <p className="font-medium">Unable to load fulfillment details</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {getApiErrorMessage(
                  detailsQuery.error,
                  "An unexpected error occurred.",
                )}
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => detailsQuery.refetch()}
                className="mt-4 h-10 px-4"
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                Retry
              </Button>
            </div>
          )}

          {detailsQuery.data && (
            <ProcessingDetails
              key={detailsQuery.data.fulfillmentId}
              details={detailsQuery.data}
              onRefresh={refresh}
              onSuccess={showSuccess}
            />
          )}
        </div>
      </div>
    </PageShell>
  );
}

function PageShell({ children }: { children: ReactNode }) {
  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">OPERATIONS</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Fulfillment Processing
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Allocate, pick, pack, verify, and formally issue approved
            requisition items. Stock is deducted only during formal issuance.
          </p>
        </div>
        <Link
          to="/fulfillment"
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Fulfillment Queue
        </Link>
      </div>
      {children}
    </section>
  );
}

function MetaTile({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0 rounded-lg border border-border bg-muted/20 p-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm font-medium">{value}</dd>
    </div>
  );
}

function WorkflowStepper({ details }: { details: FulfillmentDetails }) {
  const steps = [
    { label: "Accepted", done: true },
    {
      label: "Picked",
      done: details.items.every(
        (item) => item.preparedQuantity >= item.approvedQuantity,
      ),
    },
    {
      label: "Packed",
      done: details.items.every(
        (item) => item.packedQuantity >= item.preparedQuantity,
      ),
    },
    { label: "Verified", done: details.isVerified },
    { label: "Issued", done: details.issuances.length > 0 },
  ];
  const currentIndex = steps.findIndex((step) => !step.done);

  return (
    <ol className="grid gap-2 sm:grid-cols-5" aria-label="Fulfillment progress">
      {steps.map((step, index) => {
        const isCurrent = !step.done && index === currentIndex;

        return (
          <li
            key={step.label}
            className={cn(
              "flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium",
              step.done
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : isCurrent
                  ? "border-primary/30 bg-primary/10 text-primary"
                  : "border-border bg-muted/20 text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px]",
                step.done
                  ? "border-emerald-500/40 bg-emerald-500/15"
                  : isCurrent
                    ? "border-primary/40 bg-primary/15"
                    : "border-border bg-background",
              )}
            >
              {step.done ? (
                <Check className="size-3" aria-hidden="true" />
              ) : (
                index + 1
              )}
            </span>
            {step.label}
          </li>
        );
      })}
    </ol>
  );
}

type ProcessingDetailsProps = {
  details: FulfillmentDetails;
  onRefresh: () => Promise<void>;
  onSuccess: (message: string) => void;
};

function ProcessingDetails({
  details,
  onRefresh,
  onSuccess,
}: ProcessingDetailsProps) {
  const { hasPermission } = usePermissions();
  const canPrepare = hasPermission(FULFILLMENT_PERMISSIONS.prepare);
  const canVerify = hasPermission(FULFILLMENT_PERMISSIONS.verify);
  const canIssue = hasPermission(FULFILLMENT_PERMISSIONS.issue);

  const [allocateItem, setAllocateItem] = useState<FulfillmentItem | null>(
    null,
  );
  const [prepareItem, setPrepareItem] = useState<FulfillmentItem | null>(null);
  const [isPackageOpen, setIsPackageOpen] = useState(false);
  const [isVerifyOpen, setIsVerifyOpen] = useState(false);
  const [isIssueOpen, setIsIssueOpen] = useState(false);
  const [isHoldOpen, setIsHoldOpen] = useState(false);
  const [documentKind, setDocumentKind] = useState<"picking" | "packing" | null>(
    null,
  );

  const isClosed = isClosedStatus(details.fulfillmentStatus);
  const isOnHold = details.fulfillmentStatus === "OnHold";
  const hasRemainingToPack = details.items.some(
    (item) => item.remainingToPackQuantity > 0,
  );
  const hasAllPreparedPacked = details.items.every(
    (item) => item.packedQuantity >= item.preparedQuantity,
  );
  const hasPackedWaiting = details.items.some(
    (item) => item.packedNotIssuedQuantity > 0,
  );
  const canVerifyNow =
    canVerify &&
    !isClosed &&
    !isOnHold &&
    hasPackedWaiting &&
    hasAllPreparedPacked;
  const canIssueNow =
    canIssue && !isClosed && !isOnHold && details.isVerified && hasPackedWaiting;

  const resumeMutation = useMutation({
    mutationFn: () => resumeFulfillment(details.fulfillmentId),
    onSuccess: async () => {
      onSuccess("Fulfillment resumed.");
      await onRefresh();
    },
  });

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card">
        <div className="space-y-4 border-b border-border p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <PackageCheck className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold tracking-tight">
                    {details.requisitionNumber}
                  </h2>
                  <FulfillmentStatusBadge status={details.fulfillmentStatus} />
                </div>
                <p className="text-sm text-muted-foreground">
                  Purpose: {details.purpose || "—"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDocumentKind("picking")}
                className="h-9 gap-2 px-3"
              >
                <ClipboardList className="size-4" aria-hidden="true" />
                Picking document
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDocumentKind("packing")}
                className="h-9 gap-2 px-3"
              >
                <FileText className="size-4" aria-hidden="true" />
                Packing document
              </Button>
              {canPrepare && !isClosed && !isOnHold && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsHoldOpen(true)}
                  className="h-9 gap-2 px-3"
                >
                  <Pause className="size-4" aria-hidden="true" />
                  Hold
                </Button>
              )}
              {canPrepare && isOnHold && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => resumeMutation.mutate()}
                  disabled={resumeMutation.isPending}
                  className="h-9 gap-2 px-3"
                >
                  <Play className="size-4" aria-hidden="true" />
                  Resume
                </Button>
              )}
            </div>
          </div>

          <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetaTile
              label="Requesting department"
              value={`${details.requestingDepartmentName ?? "Requesting department"}${
                details.requestingDepartmentCode
                  ? ` (${details.requestingDepartmentCode})`
                  : ""
              }`}
            />
            <MetaTile
              label="Requested by"
              value={details.requestedByEmployeeName ?? "—"}
            />
            <MetaTile
              label="Accepted"
              value={`${details.acceptedByEmployeeName ?? "—"} · ${formatDateTime(
                details.acceptedAtUtc,
              )}`}
            />
            <MetaTile
              label="Final approved"
              value={formatDateTime(details.finalApprovedAtUtc)}
            />
          </dl>

          {details.isVerified && details.verifiedAtUtc && (
            <p className="flex items-center gap-1.5 text-sm font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="size-4" aria-hidden="true" />
              Verified on {formatDateTime(details.verifiedAtUtc)}
            </p>
          )}

          <WorkflowStepper details={details} />
        </div>

        {isOnHold && details.holdReason && (
          <div className="flex items-start gap-2 border-b border-border bg-orange-500/10 p-3 text-sm text-orange-700 dark:text-orange-400">
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>On hold: {details.holdReason}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-muted/20 p-4">
          {canPrepare && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsPackageOpen(true)}
              disabled={isClosed || isOnHold || !hasRemainingToPack}
              className="h-9 gap-2 px-3"
            >
              <Package className="size-4" aria-hidden="true" />
              Create package
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={() => setIsVerifyOpen(true)}
            disabled={!canVerifyNow}
            className="h-9 gap-2 px-3"
          >
            <ShieldCheck className="size-4" aria-hidden="true" />
            Verify packed items
          </Button>
          <Button
            type="button"
            onClick={() => setIsIssueOpen(true)}
            disabled={!canIssueNow}
            className="h-9 gap-2 px-3"
          >
            <Send className="size-4" aria-hidden="true" />
            Issue inventory
          </Button>
          {!isClosed && !isOnHold && !details.isVerified && hasPackedWaiting && (
            <span className="text-xs text-muted-foreground">
              Verify packed items before formal issuance.
            </span>
          )}
          {hasRemainingToPack && !isOnHold && !isClosed && (
            <span className="text-xs text-muted-foreground">
              {formatQuantity(
                details.items.reduce(
                  (total, item) => total + item.remainingToPackQuantity,
                  0,
                ),
              )}{" "}
              prepared quantity is waiting to be packed.
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="whitespace-nowrap px-4 py-3 font-medium">Item</th>
                <th className="whitespace-nowrap px-4 py-3 font-medium">Approved</th>
                <th className="whitespace-nowrap px-4 py-3 font-medium">Allocated</th>
                <th className="whitespace-nowrap px-4 py-3 font-medium">Prepared</th>
                <th className="whitespace-nowrap px-4 py-3 font-medium">Packed</th>
                <th className="whitespace-nowrap px-4 py-3 font-medium">Issued</th>
                <th className="whitespace-nowrap px-4 py-3 font-medium">Available</th>
                <th className="whitespace-nowrap px-4 py-3 font-medium">Warehouse / location</th>
                <th className="whitespace-nowrap px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {details.items.map((item) => (
                <tr key={item.fulfillmentItemId} className="align-top hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <div className="flex min-w-44 items-start gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                        <Package className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-medium">
                          {item.itemName ?? "Inventory item"}
                        </p>
                        <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                          {item.stockNumber ?? "—"} · {item.unitOfMeasure ?? "—"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    {formatQuantity(item.approvedQuantity)}
                  </td>
                  <td className="px-4 py-3">
                    {formatQuantity(item.allocatedQuantity)}
                    <p className="text-xs text-muted-foreground">
                      {formatQuantity(item.remainingToAllocateQuantity)} left
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {formatQuantity(item.preparedQuantity)}
                    <p className="text-xs text-muted-foreground">
                      {formatQuantity(item.remainingToPrepareQuantity)} left
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {formatQuantity(item.packedQuantity)}
                    <p className="text-xs text-muted-foreground">
                      {formatQuantity(item.remainingToPackQuantity)} to pack
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {formatQuantity(item.issuedQuantity)}
                    <p className="text-xs text-muted-foreground">
                      {formatQuantity(item.packedNotIssuedQuantity)} packed,
                      not issued
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    {formatQuantity(item.availableQuantity)}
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
                  <td className="space-y-1 px-4 py-3 text-right">
                    {canPrepare &&
                      !isClosed &&
                      !isOnHold &&
                      item.remainingToAllocateQuantity > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setAllocateItem(item)}
                          className="h-8 px-2.5"
                        >
                          <ClipboardCheck
                            className="size-4"
                            aria-hidden="true"
                          />
                          Allocate
                        </Button>
                      )}
                    {canPrepare &&
                      !isClosed &&
                      !isOnHold &&
                      item.remainingToPrepareQuantity > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setPrepareItem(item)}
                          className="h-8 px-2.5"
                        >
                          <PackageCheck
                            className="size-4"
                            aria-hidden="true"
                          />
                          Pick
                        </Button>
                      )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="rounded-xl border border-border bg-card">
          <div className="border-b border-border p-4">
            <h3 className="font-semibold">Picking records</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Saved picking and preparation details. Stock is not deducted.
            </p>
          </div>
          {details.pickingRecords.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              No items have been picked yet.
            </p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {details.pickingRecords.map((record) => (
                <li key={record.pickingRecordId} className="space-y-1 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">
                      {record.itemName ?? "Inventory item"}
                    </span>
                    <span className="font-medium">
                      {formatQuantity(record.quantityPicked)}{" "}
                      {record.unitOfMeasure}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {record.warehouseName ?? "Warehouse"} /{" "}
                    {record.storageLocationCode ?? "—"} —{" "}
                    {record.storageLocationName ?? ""}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Picked by {record.pickedByEmployeeName ?? "—"} on{" "}
                    {formatDateTime(record.pickedAtUtc)}
                  </p>
                  {record.remarks && (
                    <p className="text-xs text-muted-foreground">
                      Remarks: {record.remarks}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card">
          <div className="border-b border-border p-4">
            <h3 className="font-semibold">Packages</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Packed quantities grouped into physical packages.
            </p>
          </div>
          {details.packages.length === 0 ? (
            <p className="p-4 text-sm text-muted-foreground">
              No packages have been created yet.
            </p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {details.packages.map((pkg) => (
                <li key={pkg.packageId} className="space-y-2 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{pkg.packageNumber}</span>
                    <span className="text-xs text-muted-foreground">
                      Packed by {pkg.packedByEmployeeName ?? "—"} on{" "}
                      {formatDateTime(pkg.packedAtUtc)}
                    </span>
                  </div>
                  <ul className="space-y-1 text-xs text-muted-foreground">
                    {pkg.items.map((item) => (
                      <li
                        key={item.packageItemId}
                        className="flex justify-between gap-2"
                      >
                        <span>{item.itemName ?? "Inventory item"}</span>
                        <span>
                          {formatQuantity(item.quantityPacked)}{" "}
                          {item.unitOfMeasure}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {pkg.remarks && (
                    <p className="text-xs text-muted-foreground">
                      Remarks: {pkg.remarks}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border p-4">
          <h3 className="font-semibold">Formal issuance history</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Each record is a warehouse issuance that deducted stock exactly
            once.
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
                  issued
                  {issuance.remarks ? ` · ${issuance.remarks}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {allocateItem && (
        <AllocateDialog
          details={details}
          item={allocateItem}
          onClose={() => setAllocateItem(null)}
          onSuccess={async (message) => {
            setAllocateItem(null);
            onSuccess(message);
            await onRefresh();
          }}
        />
      )}

      {prepareItem && (
        <PrepareDialog
          details={details}
          item={prepareItem}
          onClose={() => setPrepareItem(null)}
          onSuccess={async (message) => {
            setPrepareItem(null);
            onSuccess(message);
            await onRefresh();
          }}
        />
      )}

      {isPackageOpen && (
        <PackageDialog
          details={details}
          onClose={() => setIsPackageOpen(false)}
          onSuccess={async (message) => {
            setIsPackageOpen(false);
            onSuccess(message);
            await onRefresh();
          }}
        />
      )}

      {isVerifyOpen && (
        <VerifyDialog
          details={details}
          onClose={() => setIsVerifyOpen(false)}
          onSuccess={async (message) => {
            setIsVerifyOpen(false);
            onSuccess(message);
            await onRefresh();
          }}
        />
      )}

      {isIssueOpen && (
        <IssueDialog
          details={details}
          onClose={() => setIsIssueOpen(false)}
          onSuccess={async (message) => {
            setIsIssueOpen(false);
            onSuccess(message);
            await onRefresh();
          }}
        />
      )}

      {isHoldOpen && (
        <HoldDialog
          details={details}
          onClose={() => setIsHoldOpen(false)}
          onSuccess={async (message) => {
            setIsHoldOpen(false);
            onSuccess(message);
            await onRefresh();
          }}
        />
      )}

      {documentKind && (
        <DocumentDialog
          fulfillmentId={details.fulfillmentId}
          kind={documentKind}
          onClose={() => setDocumentKind(null)}
        />
      )}
    </div>
  );
}

function AllocateDialog({
  details,
  item,
  onClose,
  onSuccess,
}: {
  details: FulfillmentDetails;
  item: FulfillmentItem;
  onClose: () => void;
  onSuccess: (message: string) => void | Promise<void>;
}) {
  const [quantity, setQuantity] = useState(
    String(item.remainingToAllocateQuantity),
  );
  const [remarks, setRemarks] = useState("");

  const numeric = Number(quantity);
  const invalid =
    !Number.isFinite(numeric) ||
    numeric <= 0 ||
    numeric > item.remainingToAllocateQuantity;

  const mutation = useMutation({
    mutationFn: () =>
      allocateFulfillmentItem(details.fulfillmentId, item.requisitionItemId, {
        quantity: numeric,
        remarks: remarks.trim() || null,
      }),
    onSuccess: () =>
      onSuccess(
        `Allocated ${formatQuantity(numeric)} ${item.unitOfMeasure ?? ""} for ${item.itemName ?? "the item"}. Stock was not deducted.${
          details.isVerified
            ? " Previous verification was cleared. Verify packed items again before issuance."
            : ""
        }`.trim(),
      ),
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Allocate quantity</DialogTitle>
          <DialogDescription>
            Allocate up to the remaining approved quantity. Allocation never
            deducts inventory stock.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="allocate-quantity">
            Quantity to allocate ({item.unitOfMeasure ?? "unit"})
          </Label>
          <Input
            id="allocate-quantity"
            type="number"
            min="0"
            step="0.0001"
            max={item.remainingToAllocateQuantity}
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
          <p className="text-xs text-muted-foreground">
            Approved {formatQuantity(item.approvedQuantity)} · Allocated{" "}
            {formatQuantity(item.allocatedQuantity)} · Remaining{" "}
            {formatQuantity(item.remainingToAllocateQuantity)}
          </p>
          {invalid && (
            <p className="text-xs text-red-600 dark:text-red-400">
              Quantity must be greater than zero and cannot exceed the
              remaining approved quantity.
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="allocate-remarks">Remarks (optional)</Label>
          <Input
            id="allocate-remarks"
            value={remarks}
            onChange={(event) => setRemarks(event.target.value)}
            placeholder="Allocation note"
          />
        </div>

        {mutation.isError && (
          <p className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
            {getApiErrorMessage(mutation.error, "Unable to allocate quantity.")}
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
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            )}
            Save allocation
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PrepareDialog({
  details,
  item,
  onClose,
  onSuccess,
}: {
  details: FulfillmentDetails;
  item: FulfillmentItem;
  onClose: () => void;
  onSuccess: (message: string) => void | Promise<void>;
}) {
  const warehousesQuery = useFulfillmentWarehouses();
  const [warehouseId, setWarehouseId] = useState(item.warehouseId ?? "");
  const [locationId, setLocationId] = useState(item.storageLocationId ?? "");
  const [quantity, setQuantity] = useState(
    String(item.remainingToPrepareQuantity),
  );
  const [remarks, setRemarks] = useState("");

  const locationsQuery = useFulfillmentStorageLocations(warehouseId || null);
  const availabilityQuery = useFulfillmentAvailability(item.inventoryItemId);

  const warehouses = (warehousesQuery.data ?? []).filter(
    (warehouse) => warehouse.isActive,
  );
  const locations = (locationsQuery.data ?? []).filter(
    (location) => location.isActive,
  );

  const selectedLocationBalance =
    availabilityQuery.data?.locations.find(
      (entry) => entry.storageLocationId === locationId,
    )?.quantityOnHand ?? 0;
  const pendingAtLocation =
    item.storageLocationId === locationId
      ? item.preparedNotIssuedQuantity
      : 0;
  const maxPickable = Math.max(
    0,
    Math.min(
      item.remainingToPrepareQuantity,
      selectedLocationBalance - pendingAtLocation,
    ),
  );

  const numeric = Number(quantity);
  const invalid = !warehouseId || !locationId || !Number.isFinite(numeric) ||
    numeric <= 0 ||
    numeric > item.remainingToPrepareQuantity ||
    (availabilityQuery.isSuccess && numeric > maxPickable);

  const mutation = useMutation({
    mutationFn: () =>
      prepareFulfillmentItem(details.fulfillmentId, item.requisitionItemId, {
        warehouseId,
        storageLocationId: locationId,
        quantity: numeric,
        remarks: remarks.trim() || null,
      }),
    onSuccess: () =>
      onSuccess(
        `Picked ${formatQuantity(numeric)} ${item.unitOfMeasure ?? ""} of ${item.itemName ?? "the item"}. Stock was not deducted.${
          details.isVerified
            ? " Previous verification was cleared. Verify packed items again before issuance."
            : ""
        }`.trim(),
      ),
  });

  const exceedsRemaining = Number.isFinite(numeric) &&
    numeric > item.remainingToPrepareQuantity;
  const exceedsStock = availabilityQuery.isSuccess &&
    Number.isFinite(numeric) &&
    numeric > maxPickable;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Pick and prepare item</DialogTitle>
          <DialogDescription>
            Record the warehouse and storage location used for picking.
            Preparation never deducts inventory stock.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-md border border-border bg-muted/30 p-3 text-sm">
            <p className="font-medium">{item.itemName ?? "Inventory item"}</p>
            <p className="text-xs text-muted-foreground">
              Approved {formatQuantity(item.approvedQuantity)} · Allocated{" "}
              {formatQuantity(item.allocatedQuantity)} · Prepared{" "}
              {formatQuantity(item.preparedQuantity)} · Remaining to prepare{" "}
              {formatQuantity(item.remainingToPrepareQuantity)}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="process-warehouse">Warehouse</Label>
            <select
              id="process-warehouse"
              value={warehouseId}
              onChange={(event) => {
                setWarehouseId(event.target.value);
                setLocationId("");
              }}
              className={selectClassName}
            >
              <option value="">Select warehouse</option>
              {warehouses.map((warehouse) => (
                <option key={warehouse.warehouseId} value={warehouse.warehouseId}>
                  {warehouse.code} — {warehouse.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="process-location">Storage location</Label>
            <select
              id="process-location"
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
                Total available stock:{" "}
                {formatQuantity(availabilityQuery.data.totalAvailable)}
                {locationId
                  ? ` · selected location: ${formatQuantity(selectedLocationBalance)}`
                  : ""}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="process-quantity">Quantity to pick</Label>
            <Input
              id="process-quantity"
              type="number"
              min="0"
              step="0.0001"
              max={item.remainingToPrepareQuantity}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              placeholder={`Up to ${item.remainingToPrepareQuantity}`}
            />
            {exceedsRemaining && (
              <p className="text-xs text-red-600 dark:text-red-400">
                Quantity cannot exceed the remaining allocated quantity.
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
            <Label htmlFor="process-remarks">Remarks (optional)</Label>
            <Input
              id="process-remarks"
              value={remarks}
              onChange={(event) => setRemarks(event.target.value)}
              placeholder="Shortage observation or handling note"
            />
          </div>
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
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            )}
            Save picking record
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PackageDialog({
  details,
  onClose,
  onSuccess,
}: {
  details: FulfillmentDetails;
  onClose: () => void;
  onSuccess: (message: string) => void | Promise<void>;
}) {
  const packableItems = details.items.filter(
    (item) => item.remainingToPackQuantity > 0,
  );
  const [quantities, setQuantities] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      packableItems.map((item) => [
        item.requisitionItemId,
        String(item.remainingToPackQuantity),
      ]),
    ),
  );
  const [packageNumber, setPackageNumber] = useState("");
  const [remarks, setRemarks] = useState("");
  const [requestId] = useState(newRequestId);

  const numericQuantities = packableItems.map((item) => ({
    item,
    quantity: Number(quantities[item.requisitionItemId] ?? "0"),
  }));
  const invalid =
    numericQuantities.every(
      (line) => !Number.isFinite(line.quantity) || line.quantity <= 0,
    ) ||
    numericQuantities.some(
      (line) =>
        !Number.isFinite(line.quantity) ||
        line.quantity < 0 ||
        line.quantity > line.item.remainingToPackQuantity,
    );

  const mutation = useMutation({
    mutationFn: () =>
      createFulfillmentPackage(details.fulfillmentId, {
        requestId,
        packageNumber: packageNumber.trim() || null,
        remarks: remarks.trim() || null,
        items: numericQuantities
          .filter((line) => line.quantity > 0)
          .map((line) => ({
            requisitionItemId: line.item.requisitionItemId,
            quantityPacked: line.quantity,
          })),
      }),
    onSuccess: (updated) =>
      onSuccess(
        `Package ${updated.packages[updated.packages.length - 1]?.packageNumber ?? ""} created. Stock was not deducted.${
          details.isVerified
            ? " Previous verification was cleared. Verify packed items again before issuance."
            : ""
        }`.replace(/\s+/g, " "),
      ),
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Create package</DialogTitle>
          <DialogDescription>
            Pack prepared quantities into a package. Packed quantities cannot
            exceed prepared quantities and stock is not deducted.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {packableItems.map((item) => {
            const numeric = Number(
              quantities[item.requisitionItemId] ?? "0",
            );
            const exceeds =
              Number.isFinite(numeric) &&
              numeric > item.remainingToPackQuantity;

            return (
              <div
                key={item.fulfillmentItemId}
                className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_140px] sm:items-center"
              >
                <div>
                  <p className="text-sm font-medium">
                    {item.itemName ?? "Inventory item"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Prepared {formatQuantity(item.preparedQuantity)} · Packed{" "}
                    {formatQuantity(item.packedQuantity)} · Remaining to pack{" "}
                    {formatQuantity(item.remainingToPackQuantity)}
                  </p>
                  {exceeds && (
                    <p className="text-xs text-red-600 dark:text-red-400">
                      Cannot exceed the remaining prepared quantity.
                    </p>
                  )}
                </div>
                <Input
                  type="number"
                  min="0"
                  step="0.0001"
                  max={item.remainingToPackQuantity}
                  value={quantities[item.requisitionItemId] ?? ""}
                  onChange={(event) =>
                    setQuantities((previous) => ({
                      ...previous,
                      [item.requisitionItemId]: event.target.value,
                    }))
                  }
                  aria-label={`Quantity to pack for ${item.itemName ?? "item"}`}
                />
              </div>
            );
          })}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="package-number">Package number (optional)</Label>
            <Input
              id="package-number"
              value={packageNumber}
              onChange={(event) => setPackageNumber(event.target.value)}
              placeholder="Auto-generated when blank"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="package-remarks">Remarks (optional)</Label>
            <Input
              id="package-remarks"
              value={remarks}
              onChange={(event) => setRemarks(event.target.value)}
              placeholder="Package note"
            />
          </div>
        </div>

        {mutation.isError && (
          <p className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
            {getApiErrorMessage(mutation.error, "Unable to create package.")}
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
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            )}
            Save package
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function VerifyDialog({
  details,
  onClose,
  onSuccess,
}: {
  details: FulfillmentDetails;
  onClose: () => void;
  onSuccess: (message: string) => void | Promise<void>;
}) {
  const [remarks, setRemarks] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      verifyFulfillment(details.fulfillmentId, remarks.trim() || undefined),
    onSuccess: () =>
      onSuccess("Packed items verified. No stock was deducted."),
  });

  const preparedNotPacked = details.items.filter(
    (item) => item.packedQuantity < item.preparedQuantity,
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Verify packed items</DialogTitle>
          <DialogDescription>
            Confirm that all prepared quantities are packed correctly. Packed
            items can be formally issued only after verification.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 rounded-md border border-border bg-muted/30 p-3 text-sm">
          {details.items
            .filter((item) => item.packedNotIssuedQuantity > 0)
            .map((item) => (
              <div
                key={item.fulfillmentItemId}
                className="flex items-center justify-between gap-2"
              >
                <span>{item.itemName ?? "Inventory item"}</span>
                <span className="font-medium">
                  {formatQuantity(item.packedNotIssuedQuantity)}{" "}
                  {item.unitOfMeasure}
                </span>
              </div>
            ))}
        </div>

        {preparedNotPacked.length > 0 && (
          <p className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400">
            Pack all prepared quantities before verification.
          </p>
        )}

        <div className="space-y-2">
          <Label htmlFor="verify-remarks">Remarks (optional)</Label>
          <Input
            id="verify-remarks"
            value={remarks}
            onChange={(event) => setRemarks(event.target.value)}
            placeholder="Verification note"
          />
        </div>

        {mutation.isError && (
          <p className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
            {getApiErrorMessage(
              mutation.error,
              "Unable to verify packed items.",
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
            disabled={
              mutation.isPending ||
              preparedNotPacked.length > 0 ||
              !details.items.some((item) => item.packedNotIssuedQuantity > 0)
            }
            className="h-10 px-4"
          >
            {mutation.isPending && (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            )}
            Confirm verification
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
  onSuccess: (message: string) => void | Promise<void>;
}) {
  const issuableItems = details.items.filter(
    (item) => item.packedNotIssuedQuantity > 0,
  );
  const [quantities, setQuantities] = useState<Record<string, string>>(() =>
    Object.fromEntries(
      issuableItems.map((item) => [
        item.requisitionItemId,
        String(item.packedNotIssuedQuantity),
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
    .filter((line) => Number.isFinite(line.quantity) && line.quantity > 0);

  const invalid =
    lines.length === 0 ||
    issuableItems.some((item) => {
      const value = Number(quantities[item.requisitionItemId] ?? "0");
      return (
        !Number.isFinite(value) ||
        value < 0 ||
        value > item.packedNotIssuedQuantity
      );
    });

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
        `Inventory formally issued${latest ? ` on ${latest.issuanceNumber}` : ""}. Stock was deducted once for the issued quantities only.`,
      );
    },
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Formal issuance</DialogTitle>
          <DialogDescription>
            This creates a warehouse issuance and deducts only the issued
            quantities from inventory. Issuance cannot exceed approved
            quantities, and repeating the same request will not deduct stock
            twice.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {issuableItems.map((item) => {
            const numeric = Number(
              quantities[item.requisitionItemId] ?? "0",
            );
            const exceeds =
              Number.isFinite(numeric) &&
              numeric > item.packedNotIssuedQuantity;

            return (
              <div
                key={item.fulfillmentItemId}
                className="grid gap-2 rounded-md border border-border p-3 sm:grid-cols-[1fr_140px] sm:items-center"
              >
                <div>
                  <p className="text-sm font-medium">
                    {item.itemName ?? "Inventory item"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Verified packed waiting:{" "}
                    {formatQuantity(item.packedNotIssuedQuantity)}{" "}
                    {item.unitOfMeasure} · {item.warehouseName ?? "Warehouse"} /{" "}
                    {item.storageLocationCode ?? "Location"}
                  </p>
                  {exceeds && (
                    <p className="text-xs text-red-600 dark:text-red-400">
                      Cannot exceed the verified packed quantity.
                    </p>
                  )}
                </div>
                <Input
                  type="number"
                  min="0"
                  step="0.0001"
                  max={item.packedNotIssuedQuantity}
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
            );
          })}
        </div>

        <div className="space-y-2">
          <Label htmlFor="processing-issue-remarks">Remarks (optional)</Label>
          <Input
            id="processing-issue-remarks"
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
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            )}
            Confirm formal issuance
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function HoldDialog({
  details,
  onClose,
  onSuccess,
}: {
  details: FulfillmentDetails;
  onClose: () => void;
  onSuccess: (message: string) => void | Promise<void>;
}) {
  const [reason, setReason] = useState("");
  const mutation = useMutation({
    mutationFn: () => holdFulfillment(details.fulfillmentId, reason.trim()),
    onSuccess: () => onSuccess("Fulfillment placed on hold."),
  });

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Place fulfillment on hold</DialogTitle>
          <DialogDescription>
            Provide a reason. Processing actions are blocked until the
            fulfillment is resumed.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="processing-hold-reason">Hold reason</Label>
          <Input
            id="processing-hold-reason"
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Example: waiting for stock arrival"
          />
        </div>

        {mutation.isError && (
          <p className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
            {getApiErrorMessage(mutation.error, "Unable to place on hold.")}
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
            disabled={!reason.trim() || mutation.isPending}
            className="h-10 px-4"
          >
            {mutation.isPending && (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            )}
            Place on hold
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DocumentDialog({
  fulfillmentId,
  kind,
  onClose,
}: {
  fulfillmentId: string;
  kind: "picking" | "packing";
  onClose: () => void;
}) {
  const pickingQuery = useFulfillmentPickingDocument(
    fulfillmentId,
    kind === "picking",
  );
  const packingQuery = useFulfillmentPackingDocument(
    fulfillmentId,
    kind === "packing",
  );

  const query = kind === "picking" ? pickingQuery : packingQuery;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {kind === "picking" ? "Picking document" : "Packing document"}
          </DialogTitle>
          <DialogDescription>
            Generated from saved {kind} records. This is not a dispatch or
            receiving document.
          </DialogDescription>
        </DialogHeader>

        {query.isPending && (
          <div
            role="status"
            className="flex items-center justify-center gap-2 rounded-lg border border-border p-8 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading document...
          </div>
        )}

        {query.isError && (
          <p className="rounded-md border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-700 dark:text-red-400">
            {getApiErrorMessage(query.error, "Unable to load document.")}
          </p>
        )}

        {kind === "picking" && pickingQuery.data && (
          <PickingDocumentView document={pickingQuery.data} />
        )}

        {kind === "packing" && packingQuery.data && (
          <PackingDocumentView document={packingQuery.data} />
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 px-4"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function PickingDocumentView({
  document,
}: {
  document: FulfillmentPickingDocument;
}) {
  return (
    <div className="space-y-3 text-sm">
      <div className="rounded-md border border-border bg-muted/30 p-3">
        <p className="font-medium">Requisition {document.requisitionNumber}</p>
        <p className="text-xs text-muted-foreground">
          Requesting: {document.requestingDepartmentName ?? "—"}
          {document.requestingDepartmentCode
            ? ` (${document.requestingDepartmentCode})`
            : ""}{" "}
          · Processing: {document.processingDepartmentName ?? "—"}
          {document.processingDepartmentCode
            ? ` (${document.processingDepartmentCode})`
            : ""}
        </p>
        <p className="text-xs text-muted-foreground">
          Generated {formatDateTime(document.generatedAtUtc)}
        </p>
      </div>

      {document.lines.length === 0 ? (
        <p className="rounded-md border border-dashed border-border p-4 text-center text-muted-foreground">
          No picking records have been saved yet.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2 font-medium">Item</th>
                <th className="px-3 py-2 font-medium">Warehouse / location</th>
                <th className="px-3 py-2 text-right font-medium">Quantity</th>
                <th className="px-3 py-2 font-medium">Picked by</th>
                <th className="px-3 py-2 font-medium">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {document.lines.map((line) => (
                <tr key={line.pickingRecordId}>
                  <td className="px-3 py-2">
                    <p className="font-medium">
                      {line.itemName ?? "Inventory item"}
                    </p>
                    <p className="text-muted-foreground">
                      {line.stockNumber ?? "—"}
                    </p>
                  </td>
                  <td className="px-3 py-2">
                    {line.warehouseName ?? "—"} /{" "}
                    {line.storageLocationCode ?? "—"}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {formatQuantity(line.quantityPicked)}{" "}
                    {line.unitOfMeasure}
                  </td>
                  <td className="px-3 py-2">
                    {line.pickedByEmployeeName ?? "—"}
                    <p className="text-muted-foreground">
                      {formatDateTime(line.pickedAtUtc)}
                    </p>
                  </td>
                  <td className="px-3 py-2">{line.remarks ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function PackingDocumentView({
  document,
}: {
  document: FulfillmentPackingDocument;
}) {
  return (
    <div className="space-y-3 text-sm">
      <div className="rounded-md border border-border bg-muted/30 p-3">
        <p className="font-medium">Requisition {document.requisitionNumber}</p>
        <p className="text-xs text-muted-foreground">
          Requesting: {document.requestingDepartmentName ?? "—"}
          {document.requestingDepartmentCode
            ? ` (${document.requestingDepartmentCode})`
            : ""}{" "}
          · Processing: {document.processingDepartmentName ?? "—"}
          {document.processingDepartmentCode
            ? ` (${document.processingDepartmentCode})`
            : ""}
        </p>
        <p className="text-xs text-muted-foreground">
          Packages: {document.packageCount} · Total packed:{" "}
          {formatQuantity(document.totalQuantityPacked)} · Generated{" "}
          {formatDateTime(document.generatedAtUtc)}
        </p>
      </div>

      {document.packages.length === 0 ? (
        <p className="rounded-md border border-dashed border-border p-4 text-center text-muted-foreground">
          No packages have been created yet.
        </p>
      ) : (
        <div className="space-y-2">
          {document.packages.map((pkg) => (
            <div
              key={pkg.packageId}
              className="rounded-md border border-border p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{pkg.packageNumber}</span>
                <span className="text-xs text-muted-foreground">
                  Packed by {pkg.packedByEmployeeName ?? "—"} on{" "}
                  {formatDateTime(pkg.packedAtUtc)}
                </span>
              </div>
              <ul className="mt-2 space-y-1 text-xs">
                {pkg.items.map((item) => (
                  <li
                    key={`${pkg.packageId}-${item.requisitionItemId}`}
                    className="flex justify-between gap-2"
                  >
                    <span>
                      {item.itemName ?? "Inventory item"}{" "}
                      <span className="text-muted-foreground">
                        ({item.stockNumber ?? "—"})
                      </span>
                    </span>
                    <span>
                      {formatQuantity(item.quantityPacked)}{" "}
                      {item.unitOfMeasure}
                    </span>
                  </li>
                ))}
              </ul>
              {pkg.remarks && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Remarks: {pkg.remarks}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
