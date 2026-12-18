import type { LucideIcon } from "lucide-react";
import {
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  PackageCheck,
  PackageOpen,
  Truck,
} from "lucide-react";
import { Link } from "react-router-dom";

import FulfillmentStatusBadge from "@/features/fulfillment/components/FulfillmentStatusBadge";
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

const workflowLinks = [
  {
    label: "Fulfillment Queue",
    description: "Review and accept eligible requisitions in FIFO order.",
    path: "/fulfillment",
    icon: ClipboardCheck,
    available: true,
  },
  {
    label: "Fulfillment Processing",
    description: "Prepare accepted requisitions and track progress.",
    path: "/fulfillment/processing",
    icon: PackageCheck,
    available: false,
  },
  {
    label: "Delivery Dispatch",
    description: "Review prepared deliveries and coordinate dispatch.",
    path: "/fulfillment/dispatch",
    icon: Truck,
    available: false,
  },
  {
    label: "Receiving & Exceptions",
    description: "Confirm receipts and review delivery exceptions.",
    path: "/fulfillment/receiving",
    icon: PackageOpen,
    available: false,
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
  const isGlobal = dashboard.accessScope === "Global";
  const operations = dashboard.operations;

  const operationItems = operations
    ? [
        { label: "Pending acceptance", value: operations.pendingAcceptance },
        { label: "In progress", value: operations.inProgress },
        { label: "On hold", value: operations.onHold },
        {
          label: "Preparing deliveries",
          value: operations.preparingDeliveries,
        },
        {
          label: "Ready for dispatch deliveries",
          value: operations.readyForDispatchDeliveries,
        },
        { label: "Dispatched deliveries", value: operations.dispatchedDeliveries },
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

        <Link
          to="/fulfillment"
          className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 sm:self-auto"
        >
          Open queue
        </Link>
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

      {operations && (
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
                <dt className="text-sm text-muted-foreground">{item.label}</dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4">
          <h4 className="font-semibold">Delivery workspace</h4>
          <p className="mt-1 text-xs text-muted-foreground">
            Phase 1 activates the Fulfillment Queue; the remaining operational
            pages are planned for later phases.
          </p>
        </div>

        <div className="grid gap-2 p-3 sm:grid-cols-2 xl:grid-cols-4">
          {workflowLinks.map((link) => {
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
                  <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {link.label}
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[10px] font-medium tracking-wide uppercase",
                        link.available
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                          : "border-border bg-muted text-muted-foreground",
                      )}
                    >
                      {link.available ? "Active" : "Planned"}
                    </span>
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
          label="Open deliveries"
          value={dashboard.summary.openDeliveries}
          hint="Preparing or ready for dispatch"
          icon={Truck}
        />
        <StatCard
          label="Dispatched deliveries"
          value={dashboard.summary.dispatchedDeliveries}
          hint="Dispatched for your department"
          icon={PackageCheck}
        />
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
    </div>
  );
}
