import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Activity,
  BarChart3,
  CircleAlert,
  ClipboardList,
  PackageCheck,
  PieChart as PieChartIcon,
  Truck,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart as RechartsPieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type {
  FulfillmentDashboardInventory,
  FulfillmentDashboardOperations,
  FulfillmentDashboardRequesting,
} from "@/features/fulfillment/types/fulfillment";
import { formatFulfillmentStatus } from "@/features/fulfillment/types/fulfillment";
import { formatQuantity } from "@/features/planning/shared/utils/format";
import { cn } from "@/lib/utils";

const chartColors = {
  primary: "#2563eb",
  sky: "#0ea5e9",
  indigo: "#6366f1",
  violet: "#8b5cf6",
  emerald: "#10b981",
  amber: "#f59e0b",
  rose: "#f43f5e",
};

const tooltipContentStyle = {
  backgroundColor: "var(--card)",
  border: "1px solid var(--border)",
  borderRadius: "0.75rem",
  boxShadow: "0 8px 24px rgb(15 23 42 / 0.08)",
  color: "var(--card-foreground)",
  fontSize: "12px",
};

const tooltipLabelStyle = {
  color: "var(--foreground)",
  fontWeight: 600,
};

type ChartCardProps = {
  title: string;
  description: string;
  icon: LucideIcon;
  children: ReactNode;
  className?: string;
};

function ChartCard({
  title,
  description,
  icon: Icon,
  children,
  className,
}: ChartCardProps) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-xl border border-border bg-card shadow-sm",
        className,
      )}
    >
      <div className="flex items-start gap-3 border-b border-border px-5 py-4">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h4 className="font-semibold">{title}</h4>
          <p className="mt-1 text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function ChartEmptyState({ message }: { message: string }) {
  return (
    <div className="flex h-[200px] flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/20 px-4 text-center">
      <BarChart3 className="size-5 text-muted-foreground" aria-hidden="true" />
      <p className="mt-2 text-xs text-muted-foreground">{message}</p>
    </div>
  );
}

type DonutDatum = {
  name: string;
  value: number;
  color: string;
};

function DonutChart({
  data,
  ariaLabel,
  emptyMessage = "No data recorded yet.",
}: {
  data: DonutDatum[];
  ariaLabel: string;
  emptyMessage?: string;
}) {
  const total = data.reduce((sum, entry) => sum + entry.value, 0);

  if (total <= 0) {
    return <ChartEmptyState message={emptyMessage} />;
  }

  return (
    <div>
      <div className="h-[190px] w-full" role="img" aria-label={ariaLabel}>
        <ResponsiveContainer width="100%" height="100%">
          <RechartsPieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={48}
              outerRadius={74}
              paddingAngle={2}
              stroke="none"
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={tooltipContentStyle}
              labelStyle={tooltipLabelStyle}
            />
          </RechartsPieChart>
        </ResponsiveContainer>
      </div>

      <ul className="mt-3 grid gap-2 sm:grid-cols-3">
        {data.map((entry) => {
          const percentage =
            total > 0 ? Math.round((entry.value / total) * 100) : 0;

          return (
            <li
              key={entry.name}
              className="rounded-lg border border-border bg-muted/20 px-3 py-2"
            >
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color }}
                  aria-hidden="true"
                />
                <span className="truncate">{entry.name}</span>
              </div>
              <p className="mt-1 text-base font-semibold tabular-nums">
                {formatQuantity(entry.value)}
                <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                  {percentage}%
                </span>
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

type BarDatum = {
  label: string;
  value: number;
  color: string;
};

function ValueBarChart({
  data,
  seriesName,
  ariaLabel,
  emptyMessage = "No data recorded yet.",
}: {
  data: BarDatum[];
  seriesName: string;
  ariaLabel: string;
  emptyMessage?: string;
}) {
  const hasValues = data.some((entry) => entry.value > 0);

  if (!hasValues) {
    return <ChartEmptyState message={emptyMessage} />;
  }

  const height = Math.max(190, data.length * 44);

  return (
    <div
      className="w-full"
      style={{ height }}
      role="img"
      aria-label={ariaLabel}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
        >
          <CartesianGrid
            horizontal={false}
            strokeDasharray="3 3"
            stroke="var(--border)"
          />
          <XAxis
            type="number"
            allowDecimals={false}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={116}
            tickLine={false}
            axisLine={false}
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
          />
          <Tooltip
            cursor={{ fill: "var(--muted)", opacity: 0.45 }}
            contentStyle={tooltipContentStyle}
            labelStyle={tooltipLabelStyle}
          />
          <Bar
            dataKey="value"
            name={seriesName}
            radius={[0, 6, 6, 0]}
            maxBarSize={22}
          >
            {data.map((entry) => (
              <Cell key={entry.label} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/**
 * Inventory charts shown for every dashboard scope. Values come straight from
 * the inventory section of the backend dashboard response, so requesting
 * departments only see the same aggregate totals already exposed to them.
 */
export function InventoryInsightsSection({
  inventory,
}: {
  inventory: FulfillmentDashboardInventory | null;
}) {
  if (!inventory) {
    return null;
  }

  const healthyItems = Math.max(
    inventory.totalItems - inventory.lowStockItems - inventory.outOfStockItems,
    0,
  );

  const healthData: DonutDatum[] = [
    { name: "Healthy", value: healthyItems, color: chartColors.emerald },
    { name: "Low stock", value: inventory.lowStockItems, color: chartColors.amber },
    { name: "Out of stock", value: inventory.outOfStockItems, color: chartColors.rose },
  ];

  const movementTotals = new Map<string, number>();
  for (const movement of inventory.recentStockMovements) {
    movementTotals.set(
      movement.transactionType,
      (movementTotals.get(movement.transactionType) ?? 0) + movement.quantity,
    );
  }

  const movementData: BarDatum[] = [
    {
      label: "Stock in",
      value: movementTotals.get("StockIn") ?? 0,
      color: chartColors.emerald,
    },
    {
      label: "Stock out",
      value: movementTotals.get("StockOut") ?? 0,
      color: chartColors.rose,
    },
    {
      label: "Adjustment",
      value: movementTotals.get("Adjustment") ?? 0,
      color: chartColors.sky,
    },
  ];

  return (
    <section aria-labelledby="inventory-insights-heading" className="space-y-4">
      <div>
        <p className="text-sm font-medium text-primary">INSIGHTS</p>
        <h3
          id="inventory-insights-heading"
          className="mt-1 text-xl font-semibold tracking-tight"
        >
          Inventory insights
        </h3>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Stock health and recent movement volume at a glance.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Stock health"
          description="Item availability across healthy, low-stock, and out-of-stock levels."
          icon={PieChartIcon}
        >
          <DonutChart
            data={healthData}
            ariaLabel="Stock health distribution"
            emptyMessage="No inventory items to chart yet."
          />
        </ChartCard>

        <ChartCard
          title="Stock movement volume"
          description="Quantities recorded in recent stock movements grouped by transaction type."
          icon={Activity}
        >
          <ValueBarChart
            data={movementData}
            seriesName="Quantity"
            ariaLabel="Recent stock movement volume by transaction type"
            emptyMessage="No recent stock movements to chart yet."
          />
        </ChartCard>
      </div>
    </section>
  );
}

/**
 * Operational charts for the processing department and System Administrator.
 */
export function OperationsAnalyticsSection({
  operations,
}: {
  operations: FulfillmentDashboardOperations;
}) {
  const requisitionData: BarDatum[] = [
    {
      label: "Pending acceptance",
      value: operations.pendingAcceptance,
      color: chartColors.sky,
    },
    {
      label: "In progress",
      value: operations.inProgress,
      color: chartColors.indigo,
    },
    {
      label: "On hold",
      value: operations.onHold,
      color: chartColors.amber,
    },
    {
      label: "Completed",
      value: operations.completedFulfillments,
      color: chartColors.emerald,
    },
  ];

  const itemData: BarDatum[] = [
    {
      label: "Being prepared",
      value: operations.itemsBeingPrepared,
      color: chartColors.sky,
    },
    {
      label: "Awaiting verification",
      value: operations.itemsAwaitingVerification,
      color: chartColors.amber,
    },
    {
      label: "Ready for issuance",
      value: operations.itemsReadyForIssuance,
      color: chartColors.emerald,
    },
  ];

  const deliveryData: BarDatum[] = [
    {
      label: "Preparing",
      value: operations.preparingDeliveries,
      color: chartColors.sky,
    },
    {
      label: "Ready for dispatch",
      value: operations.readyForDispatchDeliveries,
      color: chartColors.emerald,
    },
    {
      label: "Dispatched",
      value: operations.dispatchedDeliveries,
      color: chartColors.indigo,
    },
    {
      label: "Awaiting receiving",
      value: operations.dispatchedAwaitingReceivingDeliveries,
      color: chartColors.amber,
    },
    {
      label: "Partially received",
      value: operations.partiallyReceivedDeliveries,
      color: chartColors.violet,
    },
  ];

  const discrepancyData: DonutDatum[] = [
    { name: "Open", value: operations.openDiscrepancies, color: chartColors.rose },
    {
      name: "Under review",
      value: operations.underReviewDiscrepancies,
      color: chartColors.amber,
    },
    {
      name: "Resolved",
      value: operations.resolvedDiscrepancies,
      color: chartColors.emerald,
    },
  ];

  return (
    <section aria-labelledby="operations-analytics-heading" className="space-y-4">
      <div>
        <p className="text-sm font-medium text-primary">ANALYTICS</p>
        <h3
          id="operations-analytics-heading"
          className="mt-1 text-xl font-semibold tracking-tight"
        >
          Operations analytics
        </h3>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Visual breakdown of active requisitions, item preparation, deliveries,
          and receiving exceptions.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Requisition pipeline"
          description="Requisitions by current fulfillment stage."
          icon={ClipboardList}
        >
          <ValueBarChart
            data={requisitionData}
            seriesName="Requisitions"
            ariaLabel="Requisition pipeline by fulfillment stage"
            emptyMessage="No requisitions in the pipeline yet."
          />
        </ChartCard>

        <ChartCard
          title="Item preparation"
          description="Allocated items moving through preparation and verification."
          icon={PackageCheck}
        >
          <ValueBarChart
            data={itemData}
            seriesName="Items"
            ariaLabel="Item preparation stages"
            emptyMessage="No items in preparation yet."
          />
        </ChartCard>

        <ChartCard
          title="Delivery pipeline"
          description="Deliveries by dispatch and receiving progress."
          icon={Truck}
        >
          <ValueBarChart
            data={deliveryData}
            seriesName="Deliveries"
            ariaLabel="Delivery pipeline by dispatch and receiving status"
            emptyMessage="No deliveries in the pipeline yet."
          />
        </ChartCard>

        <ChartCard
          title="Discrepancy status"
          description="Receiving exceptions grouped by review status."
          icon={CircleAlert}
        >
          <DonutChart
            data={discrepancyData}
            ariaLabel="Receiving discrepancy status distribution"
            emptyMessage="No receiving discrepancies recorded."
          />
        </ChartCard>
      </div>
    </section>
  );
}

const requisitionStatusPalette = [
  chartColors.primary,
  chartColors.sky,
  chartColors.indigo,
  chartColors.violet,
  chartColors.amber,
  chartColors.emerald,
  chartColors.rose,
];

/**
 * Read-only charts for requesting departments. Every series is scoped to the
 * department's own approved requisitions and deliveries by the backend.
 */
export function RequestingAnalyticsSection({
  requesting,
}: {
  requesting: FulfillmentDashboardRequesting;
}) {
  const statusData: DonutDatum[] = requesting.requisitionStatuses.map(
    (row, index) => ({
      name: formatFulfillmentStatus(row.status),
      value: row.count,
      color: requisitionStatusPalette[index % requisitionStatusPalette.length],
    }),
  );

  const itemIssuanceData: DonutDatum[] = [
    {
      name: "Fully issued",
      value: requesting.itemsFullyIssued,
      color: chartColors.emerald,
    },
    {
      name: "Partially issued",
      value: requesting.itemsPartiallyIssued,
      color: chartColors.amber,
    },
    {
      name: "Not issued",
      value: requesting.itemsNotIssued,
      color: chartColors.rose,
    },
  ];

  const quantityData: BarDatum[] = [
    {
      label: "Approved",
      value: requesting.approvedQuantity,
      color: chartColors.primary,
    },
    {
      label: "Issued",
      value: requesting.issuedQuantity,
      color: chartColors.sky,
    },
    {
      label: "Received",
      value: requesting.receivedQuantity,
      color: chartColors.emerald,
    },
    {
      label: "Outstanding issue",
      value: requesting.outstandingIssueQuantity,
      color: chartColors.amber,
    },
    {
      label: "Outstanding receipt",
      value: requesting.outstandingReceiptQuantity,
      color: chartColors.violet,
    },
  ];

  const deliveryData: BarDatum[] = [
    {
      label: "Dispatched",
      value: requesting.dispatchedDeliveries,
      color: chartColors.sky,
    },
    {
      label: "Received",
      value: requesting.receivedDeliveries,
      color: chartColors.emerald,
    },
    {
      label: "Partially received",
      value: requesting.partiallyReceivedDeliveries,
      color: chartColors.amber,
    },
    {
      label: "Outstanding",
      value: requesting.outstandingDeliveries,
      color: chartColors.rose,
    },
  ];

  return (
    <section aria-labelledby="requesting-analytics-heading" className="space-y-4">
      <div>
        <p className="text-sm font-medium text-primary">ANALYTICS</p>
        <h3
          id="requesting-analytics-heading"
          className="mt-1 text-xl font-semibold tracking-tight"
        >
          Department fulfillment analytics
        </h3>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Read-only visual summaries of your requisitions, item issuance,
          quantities, and deliveries.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard
          title="Requisition status mix"
          description="Approved requisitions from your department by fulfillment status."
          icon={ClipboardList}
        >
          <DonutChart
            data={statusData}
            ariaLabel="Requisition status distribution"
            emptyMessage="No approved requisitions to chart yet."
          />
        </ChartCard>

        <ChartCard
          title="Item issuance status"
          description="Approved requisition items by issuance state."
          icon={PackageCheck}
        >
          <DonutChart
            data={itemIssuanceData}
            ariaLabel="Item issuance status distribution"
            emptyMessage="No approved requisition items to chart yet."
          />
        </ChartCard>

        <ChartCard
          title="Quantity fulfillment"
          description="Approved, issued, received, and outstanding quantities."
          icon={Activity}
        >
          <ValueBarChart
            data={quantityData}
            seriesName="Quantity"
            ariaLabel="Approved, issued, received, and outstanding quantities"
            emptyMessage="No quantities recorded yet."
          />
        </ChartCard>

        <ChartCard
          title="Delivery progress"
          description="Delivery outcomes for your department's requisitions."
          icon={Truck}
        >
          <ValueBarChart
            data={deliveryData}
            seriesName="Deliveries"
            ariaLabel="Delivery progress breakdown"
            emptyMessage="No deliveries recorded yet."
          />
        </ChartCard>
      </div>
    </section>
  );
}
