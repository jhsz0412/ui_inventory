import type { LucideIcon } from "lucide-react";
import {
  Activity,
  ArrowLeftRight,
  ArrowRight,
  Boxes,
  CircleAlert,
  ClipboardList,
  Package,
} from "lucide-react";
import { Link } from "react-router-dom";

import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { INVENTORY_PERMISSIONS } from "@/features/inventory/permissions";
import type {
  FulfillmentDashboardInventory,
  FulfillmentDashboardRequisitionActivity,
} from "@/features/fulfillment/types/fulfillment";
import { REQUISITION_PERMISSIONS } from "@/features/requisitions/permissions";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { formatQuantity } from "@/features/planning/shared/utils/format";
import { cn } from "@/lib/utils";

type MetricTone = "primary" | "sky" | "emerald" | "amber" | "rose";

const metricToneStyles: Record<MetricTone, string> = {
  primary: "bg-primary/10 text-primary",
  sky: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
  emerald: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  amber: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  rose: "bg-rose-500/10 text-rose-700 dark:text-rose-400",
};

type MetricCardProps = {
  label: string;
  value: string;
  hint: string;
  icon: LucideIcon;
  tone: MetricTone;
};

function MetricCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: MetricCardProps) {
  return (
    <article className="rounded-xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-lg",
            metricToneStyles[tone],
          )}
        >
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

/**
 * Shared inventory metrics. The backend returns aggregate stock figures for
 * every dashboard scope, so requesting departments see the same totals without
 * gaining access to another department's requisitions or movements.
 */
export function InventoryMetricsGrid({
  inventory,
}: {
  inventory: FulfillmentDashboardInventory | null;
}) {
  if (!inventory) {
    return (
      <section className="rounded-xl border border-border bg-card px-6 py-10 text-center">
        <p className="text-sm font-medium">Inventory metrics are unavailable</p>
        <p className="mt-1 text-xs text-muted-foreground">
          Refresh the dashboard to try loading inventory totals again.
        </p>
      </section>
    );
  }

  const metrics: MetricCardProps[] = [
    {
      label: "Total items",
      value: formatQuantity(inventory.totalItems),
      hint: "Registered inventory items",
      icon: Package,
      tone: "primary",
    },
    {
      label: "Total stocks",
      value: formatQuantity(inventory.totalStockBalances),
      hint: "Stock balance records by location",
      icon: Boxes,
      tone: "sky",
    },
    {
      label: "Quantity on hand",
      value: formatQuantity(inventory.totalQuantityOnHand),
      hint: "Total units across all locations",
      icon: Activity,
      tone: "emerald",
    },
    {
      label: "Low-stock items",
      value: formatQuantity(inventory.lowStockItems),
      hint: "Above zero, at or below reorder level",
      icon: CircleAlert,
      tone: "amber",
    },
    {
      label: "Out-of-stock items",
      value: formatQuantity(inventory.outOfStockItems),
      hint: "Items with no quantity on hand",
      icon: ArrowLeftRight,
      tone: "rose",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
      {metrics.map((metric) => (
        <MetricCard key={metric.label} {...metric} />
      ))}
    </div>
  );
}

const transactionTypeLabels: Record<string, string> = {
  StockIn: "Stock in",
  StockOut: "Stock out",
  Adjustment: "Adjustment",
};

const transactionTypeClasses: Record<string, string> = {
  StockIn:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  StockOut:
    "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400",
  Adjustment:
    "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
};

function TransactionTypeBadge({ type }: { type: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        transactionTypeClasses[type] ??
          "border-border bg-muted text-muted-foreground",
      )}
    >
      {transactionTypeLabels[type] ?? type}
    </span>
  );
}

function formatSignedQuantity(type: string, quantity: number) {
  if (type === "StockIn") return `+${formatQuantity(quantity)}`;
  if (type === "StockOut") return `-${formatQuantity(quantity)}`;
  return formatQuantity(quantity);
}

/**
 * Recent stock in/out movements. For a requesting department the backend only
 * returns movements linked to that department's own requisitions.
 */
export function StockMovementPanel({
  inventory,
  showLink = true,
}: {
  inventory: FulfillmentDashboardInventory | null;
  showLink?: boolean;
}) {
  const { hasPermission } = usePermissions();
  const canViewMovements =
    showLink && hasPermission(INVENTORY_PERMISSIONS.stockRead);
  const movements = inventory?.recentStockMovements ?? [];

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-4">
        <div>
          <h3 className="font-semibold">Stock movement</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Recent stock in and out transactions, including the requisition
            that consumed stock.
          </p>
        </div>

        {canViewMovements && (
          <Link
            to="/inventory/stock-movements"
            className="shrink-0 text-sm font-medium text-primary hover:underline"
          >
            View movements
          </Link>
        )}
      </div>

      {movements.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-10 text-center">
          <span className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Activity size={20} aria-hidden="true" />
          </span>
          <p className="text-sm font-medium">No recent stock movements</p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            Stock receipts, issuances, returns, and adjustments will appear
            here.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {movements.map((movement) => {
            const isStockOut = movement.transactionType === "StockOut";
            const requisitionLabel = movement.requisitionNumber
              ? isStockOut
                ? `Consumed by requisition ${movement.requisitionNumber}`
                : `Requisition ${movement.requisitionNumber}`
              : "No linked requisition";
            const locationLabel =
              [movement.storageLocationCode, movement.storageLocationName]
                .filter(Boolean)
                .join(" · ") || "—";

            return (
              <li
                key={movement.transactionId}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">
                      {movement.itemName || movement.itemCode}
                    </p>
                    <span className="text-xs text-muted-foreground">
                      {movement.itemCode}
                    </span>
                    <TransactionTypeBadge type={movement.transactionType} />
                  </div>

                  <p
                    className={cn(
                      "mt-2 text-sm font-semibold tabular-nums",
                      isStockOut
                        ? "text-rose-700 dark:text-rose-400"
                        : movement.transactionType === "StockIn"
                          ? "text-emerald-700 dark:text-emerald-400"
                          : "text-foreground",
                    )}
                  >
                    {formatSignedQuantity(
                      movement.transactionType,
                      movement.quantity,
                    )}
                  </p>

                  <p className="mt-2 text-xs text-muted-foreground">
                    Balance {formatQuantity(movement.quantityBefore)} →{" "}
                    {formatQuantity(movement.quantityAfter)} · {locationLabel}
                  </p>

                  <p className="mt-1 text-xs">
                    <span className="font-medium">{requisitionLabel}</span>
                    {movement.referenceNumber && (
                      <span className="text-muted-foreground">
                        {" "}
                        · {movement.referenceNumber}
                      </span>
                    )}
                  </p>

                  {movement.remarks && (
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {movement.remarks}
                    </p>
                  )}
                </div>

                <p className="shrink-0 text-xs text-muted-foreground">
                  {formatDateTime(movement.createdAtUtc)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

const requisitionStatusLabels: Record<string, string> = {
  Draft: "Draft",
  Submitted: "Submitted",
  Approved: "Approved",
  Rejected: "Rejected",
  Cancelled: "Cancelled",
  Fulfilled: "Fulfilled",
  FulfillmentInProgress: "In fulfillment",
};

const requisitionStatusClasses: Record<string, string> = {
  Draft: "border-border bg-muted text-muted-foreground",
  Submitted:
    "border-sky-500/30 bg-sky-500/10 text-sky-700 dark:text-sky-400",
  Approved:
    "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  Rejected:
    "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400",
  Cancelled:
    "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-400",
  Fulfilled:
    "border-emerald-600/30 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400",
  FulfillmentInProgress:
    "border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-400",
};

function RequisitionStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        requisitionStatusClasses[status] ??
          "border-border bg-muted text-muted-foreground",
      )}
    >
      {requisitionStatusLabels[status] ?? status}
    </span>
  );
}

/**
 * "Recent transactions" repurposed as recent requisition activity. A requesting
 * department only receives its own requisitions from the backend.
 */
export function RecentRequisitionsPanel({
  inventory,
  showLink = true,
}: {
  inventory: FulfillmentDashboardInventory | null;
  showLink?: boolean;
}) {
  const { hasPermission } = usePermissions();
  const canViewRequisitions =
    showLink && hasPermission(REQUISITION_PERMISSIONS.read);
  const requisitions: FulfillmentDashboardRequisitionActivity[] =
    inventory?.recentRequisitions ?? [];

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="flex flex-col justify-between gap-2 border-b border-border px-5 py-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-semibold">Recent transactions</h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Latest requisition activity, status, and items requested.
          </p>
        </div>

        {canViewRequisitions && (
          <Link
            to="/requisitions"
            className="self-start text-sm font-medium text-primary hover:underline sm:self-auto"
          >
            View requisitions
          </Link>
        )}
      </div>

      {requisitions.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-10 text-center">
          <span className="mb-3 flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <ClipboardList size={20} aria-hidden="true" />
          </span>
          <p className="text-sm font-medium">No recent requisition activity</p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            Requisitions created by your department will appear here.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border">
          {requisitions.map((requisition) => (
            <li
              key={requisition.requisitionId}
              className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-medium">
                    {requisition.requisitionNumber}
                  </p>
                  <RequisitionStatusBadge status={requisition.status} />
                  {requisition.departmentName && (
                    <span className="text-xs text-muted-foreground">
                      {requisition.departmentName}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {requisition.itemCount} item
                  {requisition.itemCount === 1 ? "" : "s"} · Requested{" "}
                  {formatDateTime(requisition.requestedAtUtc)}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {requisition.purpose}
                </p>
              </div>
              <ArrowRight
                className="hidden size-4 shrink-0 text-muted-foreground sm:block"
                aria-hidden="true"
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
