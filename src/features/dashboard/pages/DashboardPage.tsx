import type { ReactNode } from "react";
import { useMemo, useState } from "react";
import {
  CircleAlert,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
} from "lucide-react";

import {
  AnalyticsCategoryBarChart,
  AnalyticsChartCard,
  AnalyticsChartEmpty,
  AnalyticsChartSkeleton,
  AnalyticsDonutChart,
  AnalyticsHorizontalBarChart,
  AnalyticsInsightsPanel,
  AnalyticsSection,
  AnalyticsStatCard,
  AnalyticsTrendChart,
} from "@/features/analytics/components/AnalyticsCharts";
import {
  useAnalyticsSummary,
  useDeliveryAnalytics,
  useFulfillmentAnalytics,
  useInventoryAnalytics,
  usePpmpAnalytics,
  useRequisitionAnalytics,
} from "@/features/analytics/hooks/use-analytics";
import type { AnalyticsFilters } from "@/features/analytics/types/analytics";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { DELIVERY_PERMISSIONS } from "@/features/deliveries/permissions";
import { FULFILLMENT_PERMISSIONS } from "@/features/fulfillment/permissions";
import { INVENTORY_PERMISSIONS } from "@/features/inventory/permissions";
import { REQUISITION_PERMISSIONS } from "@/features/requisitions/permissions";
import { PLANNING_PERMISSIONS } from "@/features/planning/shared/permissions";
import { useInventoryCategories } from "@/features/inventory/hooks/use-inventory-categories";
import { useWarehouses } from "@/features/inventory/hooks/use-warehouses";
import { useDepartments } from "@/features/organization/departments/hooks/use-departments";
import { useFiscalYears } from "@/features/planning/hooks/use-fiscal-years";
import { formatPercent } from "@/features/analytics/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { Button } from "@/components/ui/button";

function toStartIso(date: string) {
  return date ? `${date}T00:00:00.000Z` : undefined;
}

function toEndIso(date: string) {
  return date ? `${date}T23:59:59.999Z` : undefined;
}

function DashboardHeader({
  title,
  description,
  periodLabel,
  lastRefreshed,
  actions,
}: {
  title: string;
  description: string;
  periodLabel: string;
  lastRefreshed: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-8 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
      <div className="relative flex flex-col justify-between gap-5 p-6 sm:flex-row sm:items-end">
        <div className="pointer-events-none absolute -right-16 -top-24 size-64 rounded-full bg-primary/10 blur-3xl" aria-hidden="true" />
        <div className="relative">
          <p className="mb-2 text-xs font-semibold tracking-[0.18em] text-primary">
            INVENTORY ANALYTICS
          </p>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{description}</p>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
            <span>Period: {periodLabel}</span>
            <span>Last refreshed: {lastRefreshed}</span>
          </div>
        </div>
        {actions && (
          <div className="relative flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}

function DashboardLoadingState() {
  return (
    <section aria-busy="true" className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-border bg-card p-10 text-center">
      <LoaderCircle className="size-6 animate-spin text-muted-foreground" aria-hidden="true" />
      <p className="mt-3 text-sm text-muted-foreground">Loading analytics...</p>
    </section>
  );
}

function DashboardErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <section className="rounded-xl border border-border bg-card px-6 py-12 text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <CircleAlert className="size-5" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-lg font-semibold">Unable to load analytics</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{message}</p>
      <Button type="button" variant="outline" onClick={onRetry} className="mt-4 h-10 px-4">
        Try again
      </Button>
    </section>
  );
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
  disabled,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { id: string; label: string }[];
  disabled?: boolean;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted-foreground">
      <span className="font-medium">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className="h-9 rounded-md border border-border bg-background px-2 text-sm text-foreground"
      >
        <option value="">All</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function DashboardPage() {
  const { hasPermission } = usePermissions();

  const canReadInventory = hasPermission(INVENTORY_PERMISSIONS.stockRead) || hasPermission(INVENTORY_PERMISSIONS.itemsRead);
  const canReadRequisitions = hasPermission(REQUISITION_PERMISSIONS.read);
  const canReadFulfillment = hasPermission(FULFILLMENT_PERMISSIONS.read);
  const canReadDeliveries = hasPermission(DELIVERY_PERMISSIONS.read);
  const canReadPpmp = hasPermission(PLANNING_PERMISSIONS.ppmpRead);

  const departmentsQuery = useDepartments();
  const fiscalYearsQuery = useFiscalYears();
  const categoriesQuery = useInventoryCategories({ enabled: canReadInventory });
  const warehousesQuery = useWarehouses({ enabled: canReadInventory });

  const [fromDate, setFromDate] = useState(() => new Date().getFullYear() + "-01-01");
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [fiscalYearId, setFiscalYearId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [warehouseId, setWarehouseId] = useState("");

  const filters: AnalyticsFilters = useMemo(
    () => ({
      fromUtc: toStartIso(fromDate),
      toUtc: toEndIso(toDate),
      fiscalYearId: fiscalYearId || undefined,
      departmentId: departmentId || undefined,
      categoryId: categoryId || undefined,
      warehouseId: warehouseId || undefined,
    }),
    [fromDate, toDate, fiscalYearId, departmentId, categoryId, warehouseId],
  );

  const handleFiscalYearChange = (value: string) => {
    setFiscalYearId(value);
    if (!value) return;
    const fiscalYear = (fiscalYearsQuery.data ?? []).find((item) => item.id === value);
    if (fiscalYear) {
      setFromDate(fiscalYear.startDate.slice(0, 10));
      setToDate(fiscalYear.endDate.slice(0, 10));
    }
  };

  const resetFilters = () => {
    const now = new Date();
    setFromDate(now.getFullYear() + "-01-01");
    setToDate(now.toISOString().slice(0, 10));
    setFiscalYearId("");
    setDepartmentId("");
    setCategoryId("");
    setWarehouseId("");
  };

  const summaryQuery = useAnalyticsSummary(filters, true);
  const inventoryQuery = useInventoryAnalytics(filters, canReadInventory);
  const requisitionQuery = useRequisitionAnalytics(filters, canReadRequisitions);
  const fulfillmentQuery = useFulfillmentAnalytics(filters, canReadFulfillment);
  const deliveryQuery = useDeliveryAnalytics(filters, canReadDeliveries);
  const ppmpQuery = usePpmpAnalytics(filters, canReadPpmp);

  const summary = summaryQuery.data;
  const inventory = inventoryQuery.data;
  const requisitions = requisitionQuery.data;
  const fulfillment = fulfillmentQuery.data;
  const delivery = deliveryQuery.data;
  const ppmp = ppmpQuery.data;

  const isGlobal = summary?.accessScope === "Global";
  const periodLabel = `${fromDate} to ${toDate}`;

  const refreshAll = () => {
    void summaryQuery.refetch();
    void inventoryQuery.refetch();
    void requisitionQuery.refetch();
    void fulfillmentQuery.refetch();
    void deliveryQuery.refetch();
    void ppmpQuery.refetch();
  };

  const lastRefreshed = summaryQuery.dataUpdatedAt
    ? new Date(summaryQuery.dataUpdatedAt).toLocaleString()
    : "—";

  if (summaryQuery.isPending) {
    return (
      <>
        <DashboardHeader
          title="Inventory Analytics"
          description="Historical inventory and operational performance at a glance"
          periodLabel={periodLabel}
          lastRefreshed="—"
        />
        <DashboardLoadingState />
      </>
    );
  }

  if (summaryQuery.isError || !summary) {
    return (
      <>
        <DashboardHeader
          title="Inventory Analytics"
          description="Historical inventory and operational performance at a glance"
          periodLabel={periodLabel}
          lastRefreshed="—"
        />
        <DashboardErrorState
          message={getApiErrorMessage(summaryQuery.error, "The analytics dashboard is temporarily unavailable.")}
          onRetry={() => void summaryQuery.refetch()}
        />
      </>
    );
  }

  const movementData = (inventory?.movementTrend ?? []).map((point) => ({
    label: point.label,
    primary: point.primaryQuantity,
    secondary: point.secondaryQuantity,
  }));

  const stockHealthData = (inventory?.stockHealth ?? []).map((row) => ({
    label: row.label,
    value: row.count,
  }));

  const topIssuedData = (inventory?.topIssuedItems ?? []).map((item) => ({
    label: item.itemName || item.itemCode,
    value: item.quantityIssued,
  }));

  const categoryData = (inventory?.categoryDistribution ?? []).map((row) => ({
    label: row.categoryName,
    value: row.itemCount,
  }));

  const warehouseData = (inventory?.warehouseDistribution ?? []).map((row) => ({
    label: row.warehouseName || row.warehouseCode,
    value: row.quantityOnHand,
  }));

  const requisitionTrendData = (requisitions?.volumeTrend ?? []).map((point) => ({
    label: point.label,
    primary: point.primaryQuantity,
    secondary: point.secondaryQuantity,
  }));

  const requisitionStatusData = (requisitions?.statusDistribution ?? []).map((row) => ({
    label: row.label,
    value: row.count,
  }));

  const departmentData = (requisitions?.departmentComparison ?? []).map((row) => ({
    label: row.departmentName || row.departmentCode,
    value: row.count,
  }));

  const topRequestedData = (requisitions?.topRequestedItems ?? []).map((item) => ({
    label: item.itemName || item.itemCode,
    value: item.quantityRequested,
  }));

  const fulfillmentTrendData = (fulfillment?.completionTrend ?? []).map((point) => ({
    label: point.label,
    primary: point.primaryQuantity,
    secondary: point.secondaryQuantity,
  }));

  const fulfillmentStatusData = (fulfillment?.statusDistribution ?? []).map((row) => ({
    label: row.label,
    value: row.count,
  }));

  const deliveryTrendData = (delivery?.trend ?? []).map((point) => ({
    label: point.label,
    primary: point.primaryQuantity,
    secondary: point.secondaryQuantity,
  }));

  const exceptionData = (delivery?.exceptionDistribution ?? []).map((row) => ({
    label: row.label,
    value: row.count,
  }));

  const ppmpFiscalData = (ppmp?.byFiscalYear ?? []).map((row) => ({
    label: row.fiscalYearName || row.fiscalYearCode,
    primary: row.plannedQuantity,
    secondary: row.utilizedQuantity,
  }));

  const ppmpDepartmentData = (ppmp?.byDepartment ?? []).map((row) => ({
    label: row.departmentName || row.departmentCode,
    primary: row.plannedQuantity,
    secondary: row.utilizedQuantity,
  }));

  const ppmpTopItemsData = (ppmp?.topItems ?? []).map((item) => ({
    label: item.itemName || item.itemCode,
    value: item.utilizedQuantity,
  }));

  const ppmpStatusData = (ppmp?.utilizationStatus ?? []).map((row) => ({
    label: row.label,
    value: row.count,
  }));

  const showDepartmentFilter = isGlobal;
  const showInventoryFilters = canReadInventory;

  return (
    <>
      <DashboardHeader
        title="Inventory Analytics"
        description="Historical inventory and operational performance at a glance"
        periodLabel={periodLabel}
        lastRefreshed={lastRefreshed}
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={refreshAll}
            disabled={summaryQuery.isFetching}
            className="h-10 gap-2 px-4"
          >
            <RefreshCw className={summaryQuery.isFetching ? "size-4 animate-spin" : "size-4"} aria-hidden="true" />
            {summaryQuery.isFetching ? "Refreshing..." : "Refresh"}
          </Button>
        }
      />

      <section className="mb-8 rounded-xl border border-border bg-card p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="font-semibold">Filters</h3>
          <Button type="button" variant="ghost" size="sm" onClick={resetFilters} className="gap-1">
            <RotateCcw className="size-3.5" aria-hidden="true" />
            Reset
          </Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            <span className="font-medium">From</span>
            <input
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
              className="h-9 rounded-md border border-border bg-background px-2 text-sm text-foreground"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs text-muted-foreground">
            <span className="font-medium">To</span>
            <input
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
              className="h-9 rounded-md border border-border bg-background px-2 text-sm text-foreground"
            />
          </label>
          <FilterSelect
            label="Fiscal year"
            value={fiscalYearId}
            onChange={handleFiscalYearChange}
            options={(fiscalYearsQuery.data ?? []).map((item) => ({
              id: item.id,
              label: `${item.code} - ${item.name}`,
            }))}
          />
          {showDepartmentFilter && (
            <FilterSelect
              label="Department"
              value={departmentId}
              onChange={setDepartmentId}
              options={(departmentsQuery.data ?? []).map((item) => ({
                id: item.id,
                label: `${item.code} - ${item.name}`,
              }))}
            />
          )}
          {showInventoryFilters && (
            <FilterSelect
              label="Category"
              value={categoryId}
              onChange={setCategoryId}
              options={(categoriesQuery.data ?? []).map((item) => ({
                id: item.id,
                label: item.name,
              }))}
            />
          )}
          {showInventoryFilters && (
            <FilterSelect
              label="Warehouse"
              value={warehouseId}
              onChange={setWarehouseId}
              options={(warehousesQuery.data ?? []).map((item) => ({
                id: item.id,
                label: item.name,
              }))}
            />
          )}
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">
          Active filters affect all compatible analytics sections.
        </p>
      </section>

      <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <AnalyticsStatCard
          label="Stock issued"
          value={formatMetric(summary.stockIssuedQuantity)}
          caption="Selected period"
          tooltip="Total quantity issued during the selected period."
        />
        <AnalyticsStatCard
          label="Stock received"
          value={formatMetric(summary.stockReceivedQuantity)}
          caption="Selected period"
          tooltip="Total quantity received during the selected period."
        />
        <AnalyticsStatCard
          label="Requisitions submitted"
          value={formatMetric(summary.requisitionsSubmitted)}
          caption="Selected period"
          tooltip="Requisitions submitted during the selected period."
        />
        <AnalyticsStatCard
          label="Fulfillment completion rate"
          value={formatPercent(summary.fulfillmentCompletionRate)}
          caption="Accepted records"
          tooltip="Completed accepted fulfillment records."
        />
        <AnalyticsStatCard
          label="Low-stock items"
          value={formatMetric(summary.lowStockItems)}
          caption="Current snapshot"
          tooltip="Items currently at or below reorder level."
        />
      </section>

      {canReadInventory && (
        <AnalyticsSection
          id="inventory-activity"
          title="Inventory activity trends"
          description="Stock movement and availability during the selected period."
        >
          <div className="grid gap-4 lg:grid-cols-2">
            <AnalyticsChartCard
              title="Stock in vs stock out"
              description="Received and issued quantities grouped by period."
            >
              {inventoryQuery.isPending ? (
                <AnalyticsChartSkeleton />
              ) : inventoryQuery.isError ? (
                <AnalyticsChartEmpty message="Inventory analytics unavailable." />
              ) : (
                <AnalyticsTrendChart
                  data={movementData}
                  ariaLabel="Stock in versus stock out trend"
                  primaryLabel="Stock in"
                  secondaryLabel="Stock out"
                />
              )}
            </AnalyticsChartCard>
            <AnalyticsChartCard title="Stock health distribution" description="Healthy, low, and out-of-stock items.">
              {inventoryQuery.isPending ? (
                <AnalyticsChartSkeleton />
              ) : (
                <AnalyticsDonutChart data={stockHealthData} ariaLabel="Stock health distribution" />
              )}
            </AnalyticsChartCard>
            <AnalyticsChartCard title="Top 10 most issued items" description="Highest issued quantities in the selected period.">
              {inventoryQuery.isPending ? (
                <AnalyticsChartSkeleton />
              ) : (
                <AnalyticsHorizontalBarChart
                  data={topIssuedData}
                  ariaLabel="Top issued items"
                  valueLabel="Quantity issued"
                />
              )}
            </AnalyticsChartCard>
            <AnalyticsChartCard title="Inventory category distribution" description="Item counts by category.">
              {inventoryQuery.isPending ? (
                <AnalyticsChartSkeleton />
              ) : (
                <AnalyticsCategoryBarChart data={categoryData} ariaLabel="Category distribution" valueLabel="Items" />
              )}
            </AnalyticsChartCard>
            <AnalyticsChartCard title="Warehouse stock distribution" description="Stock quantities by warehouse." className="lg:col-span-2">
              {inventoryQuery.isPending ? (
                <AnalyticsChartSkeleton />
              ) : (
                <AnalyticsHorizontalBarChart
                  data={warehouseData}
                  ariaLabel="Warehouse stock distribution"
                  valueLabel="Quantity on hand"
                />
              )}
            </AnalyticsChartCard>
          </div>
        </AnalyticsSection>
      )}

      {canReadRequisitions && (
        <AnalyticsSection
          id="requisition-analysis"
          title="Requisition analysis"
          description="Submission volume, status, and department comparison."
        >
          <div className="grid gap-4 lg:grid-cols-2">
            <AnalyticsChartCard title="Requisition volume trend" description="Submissions grouped by period.">
              {requisitionQuery.isPending ? (
                <AnalyticsChartSkeleton />
              ) : (
                <AnalyticsTrendChart
                  data={requisitionTrendData}
                  ariaLabel="Requisition volume trend"
                  primaryLabel="Submitted"
                  secondaryLabel="Other"
                />
              )}
            </AnalyticsChartCard>
            <AnalyticsChartCard title="Requisition status distribution" description="Counts by status.">
              {requisitionQuery.isPending ? (
                <AnalyticsChartSkeleton />
              ) : (
                <AnalyticsDonutChart data={requisitionStatusData} ariaLabel="Requisition status distribution" />
              )}
            </AnalyticsChartCard>
            {requisitions?.departmentComparisonAvailable && (
              <AnalyticsChartCard title="Department requisition comparison" description="Departments with the highest volumes.">
                {requisitionQuery.isPending ? (
                  <AnalyticsChartSkeleton />
                ) : (
                  <AnalyticsHorizontalBarChart
                    data={departmentData}
                    ariaLabel="Department requisition comparison"
                    valueLabel="Requisitions"
                  />
                )}
              </AnalyticsChartCard>
            )}
            <AnalyticsChartCard
              title="Top requested items"
              description="Highest requested quantities."
              className={requisitions?.departmentComparisonAvailable ? "" : "lg:col-span-2"}
            >
              {requisitionQuery.isPending ? (
                <AnalyticsChartSkeleton />
              ) : (
                <AnalyticsHorizontalBarChart
                  data={topRequestedData}
                  ariaLabel="Top requested items"
                  valueLabel="Quantity requested"
                />
              )}
            </AnalyticsChartCard>
          </div>
        </AnalyticsSection>
      )}

      {(canReadFulfillment || canReadDeliveries) && (
        <AnalyticsSection
          id="operational-performance"
          title="Operational performance"
          description="Fulfillment, delivery, and receiving analytics."
        >
          <div className="grid gap-4 lg:grid-cols-2">
            {canReadFulfillment && (
              <>
                <AnalyticsChartCard title="Fulfillment trend" description="Completed workflows over time.">
                  {fulfillmentQuery.isPending ? (
                    <AnalyticsChartSkeleton />
                  ) : (
                    <AnalyticsTrendChart
                      data={fulfillmentTrendData}
                      ariaLabel="Fulfillment trend"
                      primaryLabel="Completed"
                      secondaryLabel="Other"
                    />
                  )}
                </AnalyticsChartCard>
                <AnalyticsChartCard title="Fulfillment status distribution" description="Pending, processing, on hold, completed.">
                  {fulfillmentQuery.isPending ? (
                    <AnalyticsChartSkeleton />
                  ) : (
                    <AnalyticsDonutChart data={fulfillmentStatusData} ariaLabel="Fulfillment status distribution" />
                  )}
                </AnalyticsChartCard>
              </>
            )}
            {canReadDeliveries && (
              <>
                <AnalyticsChartCard title="Delivery and receiving trend" description="Dispatched versus received deliveries.">
                  {deliveryQuery.isPending ? (
                    <AnalyticsChartSkeleton />
                  ) : (
                    <AnalyticsTrendChart
                      data={deliveryTrendData}
                      ariaLabel="Delivery and receiving trend"
                      primaryLabel="Dispatched"
                      secondaryLabel="Received"
                    />
                  )}
                </AnalyticsChartCard>
                <AnalyticsChartCard title="Receiving exceptions" description="Open, under review, and resolved.">
                  {deliveryQuery.isPending ? (
                    <AnalyticsChartSkeleton />
                  ) : (
                    <AnalyticsDonutChart data={exceptionData} ariaLabel="Receiving exceptions" />
                  )}
                </AnalyticsChartCard>
              </>
            )}
          </div>
        </AnalyticsSection>
      )}

      {canReadPpmp && (
        <AnalyticsSection
          id="ppmp-utilization"
          title="PPMP utilization"
          description="Planned versus utilized quantities."
        >
          <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <AnalyticsStatCard
              label="Approved PPMPs"
              value={formatMetric(ppmp?.approvedPpmps)}
              caption="Approved plans"
            />
            <AnalyticsStatCard
              label="Planned quantity"
              value={formatMetric(ppmp?.plannedQuantity)}
              caption="Approved quantities"
            />
            <AnalyticsStatCard
              label="Utilized quantity"
              value={formatMetric(ppmp?.utilizedQuantity)}
              caption="Fulfilled quantities"
            />
            <AnalyticsStatCard
              label="Utilization"
              value={formatPercent(ppmp?.utilizationPercentage)}
              caption="Fulfilled / planned"
            />
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <AnalyticsChartCard title="PPMP utilization by fiscal year" description="Planned versus utilized.">
              {ppmpQuery.isPending ? (
                <AnalyticsChartSkeleton />
              ) : (
                <AnalyticsTrendChart
                  data={ppmpFiscalData}
                  ariaLabel="PPMP utilization by fiscal year"
                  primaryLabel="Planned"
                  secondaryLabel="Utilized"
                />
              )}
            </AnalyticsChartCard>
            {ppmp?.departmentComparisonAvailable && (
              <AnalyticsChartCard title="PPMP utilization by department" description="Department comparison.">
                {ppmpQuery.isPending ? (
                  <AnalyticsChartSkeleton />
                ) : (
                  <AnalyticsTrendChart
                    data={ppmpDepartmentData}
                    ariaLabel="PPMP utilization by department"
                    primaryLabel="Planned"
                    secondaryLabel="Utilized"
                  />
                )}
              </AnalyticsChartCard>
            )}
            <AnalyticsChartCard
              title="Top utilized PPMP items"
              description="Highest item utilization."
              className={ppmp?.departmentComparisonAvailable ? "" : "lg:col-span-2"}
            >
              {ppmpQuery.isPending ? (
                <AnalyticsChartSkeleton />
              ) : (
                <AnalyticsHorizontalBarChart
                  data={ppmpTopItemsData}
                  ariaLabel="Top utilized PPMP items"
                  valueLabel="Utilized quantity"
                />
              )}
            </AnalyticsChartCard>
            <AnalyticsChartCard title="PPMP utilization status" description="Fully, partially, or not utilized.">
              {ppmpQuery.isPending ? (
                <AnalyticsChartSkeleton />
              ) : (
                <AnalyticsDonutChart data={ppmpStatusData} ariaLabel="PPMP utilization status" />
              )}
            </AnalyticsChartCard>
          </div>
        </AnalyticsSection>
      )}

      <AnalyticsSection id="key-observations" title="Key observations" description="Descriptive statements based on current data.">
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
          {summaryQuery.isPending ? (
            <AnalyticsChartSkeleton />
          ) : (
            <AnalyticsInsightsPanel insights={summary.insights ?? []} />
          )}
        </div>
      </AnalyticsSection>
    </>
  );
}

function formatMetric(value: number | null | undefined) {
  if (value === null || value === undefined) return "—";
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value);
}
