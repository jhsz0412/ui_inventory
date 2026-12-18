import type { LucideIcon } from "lucide-react";
import {
  Activity,
  CheckCircle2,
  CircleAlert,
  ClipboardCheck,
  ClipboardList,
  PackageCheck,
  PackageOpen,
  Truck,
} from "lucide-react";
import { Link } from "react-router-dom";

import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { DELIVERY_PERMISSIONS } from "@/features/deliveries/permissions";
import FulfillmentStatusBadge from "@/features/fulfillment/components/FulfillmentStatusBadge";
import { FULFILLMENT_PERMISSIONS } from "@/features/fulfillment/permissions";
import type { FulfillmentDashboard } from "@/features/fulfillment/types/fulfillment";
import { formatQuantity } from "@/features/planning/shared/utils/format";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
};

function StatCard({ label, value, hint, icon: Icon }: StatCardProps) {
  return (
    <article className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums">
        {value}
      </p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </article>
  );
}

const deliveryStatusLabels: Record<string, string> = {
  Preparing: "Preparing",
  ReadyForDispatch: "Ready for dispatch",
  Dispatched: "Dispatched",
  Cancelled: "Cancelled",
};

const deliveryStatusClasses: Record<string, string> = {
  Preparing:
    "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  ReadyForDispatch:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  Dispatched:
    "border-emerald-600/30 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400",
  Cancelled: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400",
};

function DeliveryProgressBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        deliveryStatusClasses[status] ??
          "border-border bg-muted text-muted-foreground",
      )}
    >
      {deliveryStatusLabels[status] ?? status}
    </span>
  );
}

const receivingStatusLabels: Record<string, string> = {
  PendingReceiving: "Pending receiving",
  PartiallyReceived: "Partially received",
  Received: "Received",
};

const receivingStatusClasses: Record<string, string> = {
  PendingReceiving:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  PartiallyReceived:
    "border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-400",
  Received:
    "border-emerald-600/30 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400",
};

function ReceivingProgressBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        receivingStatusClasses[status] ??
          "border-border bg-muted text-muted-foreground",
      )}
    >
      {receivingStatusLabels[status] ?? status}
    </span>
  );
}

const discrepancyStatusLabels: Record<string, string> = {
  Open: "Open",
  UnderReview: "Under review",
  Resolved: "Resolved",
};

const discrepancyStatusClasses: Record<string, string> = {
  Open: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400",
  UnderReview:
    "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  Resolved:
    "border-emerald-600/30 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400",
};

function DiscrepancyStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        discrepancyStatusClasses[status] ??
          "border-border bg-muted text-muted-foreground",
      )}
    >
      {discrepancyStatusLabels[status] ?? status}
    </span>
  );
}

const activityTypeLabels: Record<string, string> = {
  Accepted: "Fulfillment accepted",
  PreparationVerified: "Items verified",
  IssuanceRecorded: "Inventory issued",
  Received: "Items received",
  DiscrepancyReported: "Discrepancy reported",
  DiscrepancyUnderReview: "Discrepancy under review",
  DiscrepancyResolved: "Discrepancy resolved",
  Completed: "Fulfillment completed",
  Dispatched: "Delivery dispatched",
};

const workflowLinks = [
  {
    label: "Fulfillment Queue",
    description: "Review and accept eligible requisitions in FIFO order.",
    path: "/fulfillment",
    icon: ClipboardCheck,
    permission: FULFILLMENT_PERMISSIONS.read,
  },
  {
    label: "Fulfillment Processing",
    description: "Prepare accepted requisitions, pack items, verify, and issue inventory.",
    path: "/fulfillment/processing",
    icon: PackageCheck,
    permission: FULFILLMENT_PERMISSIONS.read,
  },
  {
    label: "Delivery Dispatch",
    description: "Review prepared deliveries and coordinate dispatch.",
    path: "/fulfillment/dispatch",
    icon: Truck,
    permission: DELIVERY_PERMISSIONS.read,
  },
  {
    label: "Receiving & Exceptions",
    description: "Confirm receipts, record discrepancies, and review exceptions.",
    path: "/fulfillment/receiving",
    icon: PackageOpen,
    permission: FULFILLMENT_PERMISSIONS.read,
  },
] as const;

/**
 * Operational dashboard shown only to the processing department and System
 * Administrator (global access). Every value comes from the backend dashboard
 * endpoint.
 */
export function FulfillmentOperationsPanel({
  dashboard,
}: {
  dashboard: FulfillmentDashboard;
}) {
  const { hasPermission } = usePermissions();
  const isGlobal = dashboard.accessScope === "Global";
  const operations = dashboard.operations;
  const canOpenQueue = hasPermission(FULFILLMENT_PERMISSIONS.read);
  const authorizedLinks = workflowLinks.filter((link) =>
    hasPermission(link.permission),
  );

  const primaryOperations = operations
    ? [
        {
          label: "Pending Fulfillment",
          value: operations.pendingAcceptance,
          hint: "Approved requisitions awaiting acceptance",
          icon: ClipboardList,
        },
        {
          label: "In Progress",
          value: operations.inProgress,
          hint: "Accepted fulfillment records not yet completed",
          icon: PackageCheck,
        },
        {
          label: "Ready for Issuance",
          value: operations.itemsReadyForIssuance,
          hint: "Verified packed items awaiting issuance",
          icon: ClipboardCheck,
        },
        {
          label: "Ready for Dispatch",
          value: operations.readyForDispatchDeliveries,
          hint: "Deliveries ready for dispatch",
          icon: Truck,
        },
        {
          label: "Awaiting Receiving",
          value: operations.dispatchedAwaitingReceivingDeliveries,
          hint: "Dispatched deliveries not yet fully received",
          icon: PackageOpen,
        },
        {
          label: "Open Exceptions",
          value: operations.openDiscrepancies,
          hint: "Open receiving discrepancies",
          icon: CircleAlert,
        },
        {
          label: "Completed Fulfillment",
          value: operations.completedFulfillments,
          hint: "Fulfillment workflows completed after receiving",
          icon: CheckCircle2,
        },
      ]
    : [];

  const operationItems = operations
    ? [
        { label: "Pending acceptance", value: operations.pendingAcceptance },
        { label: "In progress", value: operations.inProgress },
        { label: "On hold", value: operations.onHold },
        {
          label: "Accepted fulfillment records",
          value: operations.acceptedFulfillmentRecords,
        },
        {
          label: "Issued fulfillment records",
          value: operations.issuedFulfillmentRecords,
        },
        { label: "Items being prepared", value: operations.itemsBeingPrepared },
        {
          label: "Items awaiting verification",
          value: operations.itemsAwaitingVerification,
        },
        {
          label: "Items ready for issuance",
          value: operations.itemsReadyForIssuance,
        },
        {
          label: "Preparing deliveries",
          value: operations.preparingDeliveries,
        },
        {
          label: "Ready for dispatch deliveries",
          value: operations.readyForDispatchDeliveries,
        },
        { label: "Dispatched deliveries", value: operations.dispatchedDeliveries },
        {
          label: "Dispatched awaiting receiving",
          value: operations.dispatchedAwaitingReceivingDeliveries,
        },
        {
          label: "Partially received deliveries",
          value: operations.partiallyReceivedDeliveries,
        },
        { label: "Open discrepancies", value: operations.openDiscrepancies },
        {
          label: "Under-review discrepancies",
          value: operations.underReviewDiscrepancies,
        },
        {
          label: "Resolved discrepancies",
          value: operations.resolvedDiscrepancies,
        },
        {
          label: "Completed fulfillments",
          value: operations.completedFulfillments,
        },
      ]
    : [];

  const timingRows = operations
    ? [
        {
          label: "Approval to acceptance",
          duration: operations.timings.approvalToAcceptance,
        },
        {
          label: "Acceptance to verification",
          duration: operations.timings.acceptanceToVerification,
        },
        {
          label: "Issuance to dispatch",
          duration: operations.timings.issuanceToDispatch,
        },
        {
          label: "Dispatch to first receiving",
          duration: operations.timings.dispatchToFirstReceiving,
        },
      ]
    : [];

  return (
    <section
      className="space-y-5"
      aria-labelledby="fulfillment-operations-heading"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">FULFILLMENT</p>
          <h3
            id="fulfillment-operations-heading"
            className="mt-1 text-xl font-semibold tracking-tight"
          >
            {isGlobal
              ? "Global fulfillment operations"
              : "Processing department operations"}
          </h3>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            {isGlobal
              ? "Live operational counts across all requesting departments, requisitions, and deliveries."
              : "Approved requisitions and deliveries managed by the designated processing department."}
          </p>
        </div>

        {canOpenQueue && (
          <Link
            to="/fulfillment"
            className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 sm:self-auto"
          >
            Open queue
          </Link>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Open requisitions"
          value={dashboard.summary.openRequisitions}
          hint="Pending acceptance or in progress"
          icon={ClipboardList}
        />
        <StatCard
          label="Completed requisitions"
          value={dashboard.summary.completedRequisitions}
          hint="Fulfillment workflow completed"
          icon={CheckCircle2}
        />
        <StatCard
          label="Open deliveries"
          value={dashboard.summary.openDeliveries}
          hint="Preparing or ready for dispatch"
          icon={Truck}
        />
        <StatCard
          label="Dispatched deliveries"
          value={dashboard.summary.dispatchedDeliveries}
          hint="Released from the processing department"
          icon={PackageCheck}
        />
      </div>

      {operations ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {primaryOperations.map((item) => (
              <StatCard
                key={item.label}
                label={item.label}
                value={item.value}
                hint={item.hint}
                icon={item.icon}
              />
            ))}
          </div>

          <div className="rounded-xl border border-border bg-card">
            <div className="border-b border-border px-5 py-4">
              <h4 className="font-semibold">Operational breakdown</h4>
              <p className="mt-1 text-xs text-muted-foreground">
                Counts reported by the Fulfillment and Delivery modules.
              </p>
            </div>

            <dl className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
              {operationItems.map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg border border-border bg-muted/20 p-4"
                >
                  <dt className="text-sm text-muted-foreground">
                    {item.label}
                  </dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <section className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="border-b border-border px-5 py-4">
                <h4 className="font-semibold">Workflow timings</h4>
                <p className="mt-1 text-xs text-muted-foreground">
                  Average elapsed time from recorded fulfillment timestamps.
                  Averages appear only when at least one completed sample exists.
                </p>
              </div>

              <dl className="divide-y divide-border">
                {timingRows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-4 px-5 py-3"
                  >
                    <dt className="text-sm text-muted-foreground">
                      {row.label}
                    </dt>
                    <dd className="text-right text-sm">
                      {row.duration.sampleCount > 0 &&
                      row.duration.averageHours !== null ? (
                        <>
                          <span className="font-semibold tabular-nums">
                            {row.duration.averageHours.toFixed(2)} hrs
                          </span>
                          <span className="ml-2 text-xs text-muted-foreground">
                            n = {row.duration.sampleCount}
                          </span>
                        </>
                      ) : (
                        <span className="text-muted-foreground">
                          No completed samples
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="border-b border-border px-5 py-4">
                <h4 className="font-semibold">Recent fulfillment activity</h4>
                <p className="mt-1 text-xs text-muted-foreground">
                  Latest recorded fulfillment, dispatch, and receiving events.
                </p>
              </div>

              {operations.recentActivity.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-10 text-center">
                  <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Activity className="size-5" aria-hidden="true" />
                  </span>
                  <p className="mt-3 text-sm font-medium">
                    No recent fulfillment activity
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                    Recorded events will appear here as requisitions move
                    through fulfillment.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {operations.recentActivity.map((activity) => (
                    <li
                      key={activity.id}
                      className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium">
                          {activityTypeLabels[activity.activityType] ??
                            activity.activityType}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {activity.requisitionNumber ?? "Requisition"}
                          {activity.referenceNumber
                            ? ` · ${activity.referenceNumber}`
                            : ""}
                        </p>
                      </div>
                      <p className="shrink-0 text-xs text-muted-foreground">
                        {formatDateTime(activity.occurredAtUtc)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </>
      ) : (
        <section className="rounded-xl border border-border bg-card px-6 py-10 text-center">
          <p className="text-sm font-medium">
            Operational statistics are unavailable
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Refresh the dashboard to try loading fulfillment operations again.
          </p>
        </section>
      )}

      {authorizedLinks.length > 0 && (
        <div className="rounded-xl border border-border bg-card">
          <div className="border-b border-border px-5 py-4">
            <h4 className="font-semibold">Delivery workspace</h4>
            <p className="mt-1 text-xs text-muted-foreground">
              Open the operational workspaces available to your role.
            </p>
          </div>

          <div className="grid gap-2 p-3 sm:grid-cols-2 xl:grid-cols-4">
            {authorizedLinks.map((link) => {
              const Icon = link.icon;

              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className="flex items-start gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-muted/60"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">
                      {link.label}
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {link.description}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * Read-only dashboard for requesting departments. It renders only the
 * department's own requisition and delivery progress and deliberately shows
 * no links to operational Delivery workspaces.
 */
export function RequestingDepartmentPanel({
  dashboard,
}: {
  dashboard: FulfillmentDashboard;
}) {
  const requesting = dashboard.requesting;

  if (!requesting) {
    return (
      <section className="rounded-xl border border-border bg-card px-6 py-10 text-center">
        <p className="text-sm font-medium">
          Department fulfillment summary is unavailable
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Refresh the dashboard to try loading your department summary again.
        </p>
      </section>
    );
  }

  const requisitionNumbers = new Map(
    dashboard.requisitions.map((row) => [row.requisitionId, row.requisitionNumber]),
  );

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Open requisitions"
          value={dashboard.summary.openRequisitions}
          hint="Your requisitions still in fulfillment"
          icon={ClipboardList}
        />
        <StatCard
          label="Completed requisitions"
          value={dashboard.summary.completedRequisitions}
          hint="Your completed fulfillment workflows"
          icon={CheckCircle2}
        />
        <StatCard
          label="Dispatched deliveries"
          value={requesting.dispatchedDeliveries}
          hint="Deliveries dispatched for your department"
          icon={Truck}
        />
        <StatCard
          label="Received deliveries"
          value={requesting.receivedDeliveries}
          hint="Dispatched deliveries fully received"
          icon={PackageCheck}
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border px-5 py-4">
            <h3 className="font-semibold">Requisition progress</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Approved requisitions from your department by fulfillment status.
            </p>
          </div>

          <div className="space-y-4 p-5">
            {requesting.requisitionStatuses.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No approved requisitions yet.
              </p>
            ) : (
              <ul className="flex flex-wrap gap-2">
                {requesting.requisitionStatuses.map((row) => (
                  <li
                    key={row.status}
                    className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted/20 px-3 py-2"
                  >
                    <FulfillmentStatusBadge status={row.status} />
                    <span className="text-sm font-semibold tabular-nums">
                      {row.count}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            <dl className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-border bg-muted/20 p-4">
                <dt className="text-xs text-muted-foreground">
                  Items fully issued
                </dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums">
                  {requesting.itemsFullyIssued}
                </dd>
              </div>
              <div className="rounded-lg border border-border bg-muted/20 p-4">
                <dt className="text-xs text-muted-foreground">
                  Items partially issued
                </dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums">
                  {requesting.itemsPartiallyIssued}
                </dd>
              </div>
              <div className="rounded-lg border border-border bg-muted/20 p-4">
                <dt className="text-xs text-muted-foreground">
                  Items not issued
                </dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums">
                  {requesting.itemsNotIssued}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-muted-foreground">
              {requesting.itemCount} approved requisition item
              {requesting.itemCount === 1 ? "" : "s"} in your department.
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border px-5 py-4">
            <h3 className="font-semibold">Issued progress and outstanding quantities</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Quantities reported against your department's approved
              requisitions.
            </p>
          </div>

          <dl className="grid gap-4 p-5 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <dt className="text-sm text-muted-foreground">Approved quantity</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums">
                {formatQuantity(requesting.approvedQuantity)}
              </dd>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <dt className="text-sm text-muted-foreground">Issued quantity</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums">
                {formatQuantity(requesting.issuedQuantity)}
              </dd>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <dt className="text-sm text-muted-foreground">Received quantity</dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums">
                {formatQuantity(requesting.receivedQuantity)}
              </dd>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <dt className="text-sm text-muted-foreground">
                Outstanding issuance quantity
              </dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums">
                {formatQuantity(requesting.outstandingIssueQuantity)}
              </dd>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <dt className="text-sm text-muted-foreground">
                Outstanding receipt quantity
              </dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums">
                {formatQuantity(requesting.outstandingReceiptQuantity)}
              </dd>
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <dt className="text-sm text-muted-foreground">
                Outstanding deliveries
              </dt>
              <dd className="mt-1 text-2xl font-semibold tabular-nums">
                {requesting.outstandingDeliveries}
              </dd>
              <dd className="mt-1 text-xs text-muted-foreground">
                {requesting.partiallyReceivedDeliveries} partially received
              </dd>
            </div>
          </dl>
        </section>
      </div>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-semibold">Requisitions in fulfillment</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Approved requisitions from your department and their current
            progress. Values are read-only.
          </p>
        </div>

        {dashboard.requisitions.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ClipboardList className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-medium">
              No requisitions in fulfillment yet
            </p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Approved requisitions from your department will appear here once
              they enter fulfillment.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Requisition</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Final approval</th>
                  <th className="px-4 py-3 font-medium">Items</th>
                  <th className="px-4 py-3 font-medium">Approved qty</th>
                  <th className="px-4 py-3 font-medium">Issued qty</th>
                  <th className="px-4 py-3 font-medium">Received qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {dashboard.requisitions.map((row) => (
                  <tr key={row.requisitionId} className="align-top">
                    <td className="px-4 py-3 font-medium">
                      {row.requisitionNumber}
                    </td>
                    <td className="px-4 py-3">
                      <FulfillmentStatusBadge
                        status={row.fulfillmentStatus}
                      />
                    </td>
                    <td className="px-4 py-3">
                      {row.finalApprovedAtUtc
                        ? formatDateTime(row.finalApprovedAtUtc)
                        : "—"}
                    </td>
                    <td className="px-4 py-3">{row.itemCount}</td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatQuantity(row.approvedQuantity)}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatQuantity(row.issuedQuantity)}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatQuantity(row.receivedQuantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-semibold">Deliveries for your department</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Delivery progress reported by the processing department. This view
            is read-only.
          </p>
        </div>

        {dashboard.deliveries.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Truck className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-medium">No deliveries yet</p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Deliveries prepared for your approved requisitions will appear
              here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Delivery</th>
                  <th className="px-4 py-3 font-medium">Requisition</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Receiving</th>
                  <th className="px-4 py-3 font-medium">Created</th>
                  <th className="px-4 py-3 font-medium">Ready for dispatch</th>
                  <th className="px-4 py-3 font-medium">Dispatched</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {dashboard.deliveries.map((row) => (
                  <tr key={row.deliveryId} className="align-top">
                    <td className="px-4 py-3 font-medium">
                      {row.deliveryNumber}
                    </td>
                    <td className="px-4 py-3">
                      {requisitionNumbers.get(row.requisitionId) ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      <DeliveryProgressBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3">
                      {row.receivingStatus ? (
                        <ReceivingProgressBadge status={row.receivingStatus} />
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {formatDateTime(row.createdAtUtc)}
                    </td>
                    <td className="px-4 py-3">
                      {row.readyForDispatchAtUtc
                        ? formatDateTime(row.readyForDispatchAtUtc)
                        : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {row.dispatchedAtUtc
                        ? formatDateTime(row.dispatchedAtUtc)
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="flex flex-col gap-2 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold">Related receiving discrepancies</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Discrepancies recorded against deliveries for your department's
              requisitions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/30 bg-red-500/10 px-2.5 py-1 font-medium text-red-700 dark:text-red-400">
              Open <span className="tabular-nums">{requesting.openDiscrepancies}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-medium text-amber-700 dark:text-amber-400">
              Under review{" "}
              <span className="tabular-nums">
                {requesting.underReviewDiscrepancies}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/30 bg-emerald-600/10 px-2.5 py-1 font-medium text-emerald-700 dark:text-emerald-400">
              Resolved{" "}
              <span className="tabular-nums">
                {requesting.resolvedDiscrepancies}
              </span>
            </span>
          </div>
        </div>

        {requesting.discrepancies.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <CheckCircle2 className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-medium">
              No receiving discrepancies
            </p>
            <p className="mt-1 max-w-sm text-xs text-muted-foreground">
              Discrepancies reported for your department's deliveries will
              appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Delivery</th>
                  <th className="px-4 py-3 font-medium">Requisition</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Quantity</th>
                  <th className="px-4 py-3 font-medium">Description</th>
                  <th className="px-4 py-3 font-medium">Recorded</th>
                  <th className="px-4 py-3 font-medium">Resolved</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {requesting.discrepancies.map((row) => (
                  <tr key={row.discrepancyId} className="align-top">
                    <td className="px-4 py-3 font-medium">
                      {row.deliveryNumber ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      {row.requisitionNumber ?? "—"}
                    </td>
                    <td className="px-4 py-3">{row.type}</td>
                    <td className="px-4 py-3">
                      <DiscrepancyStatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatQuantity(row.discrepancyQuantity)}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-muted-foreground">
                      {row.description}
                    </td>
                    <td className="px-4 py-3">
                      {formatDateTime(row.recordedAtUtc)}
                    </td>
                    <td className="px-4 py-3">
                      {row.resolvedAtUtc ? formatDateTime(row.resolvedAtUtc) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
