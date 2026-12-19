import {
  CircleAlert,
  ClipboardList,
  LoaderCircle,
  Package,
  RefreshCw,
} from "lucide-react";
import { Link } from "react-router-dom";

import {
  InventoryMetricsGrid,
  RecentRequisitionsPanel,
  StockMovementPanel,
} from "@/features/dashboard/components/DashboardInventorySection";
import {
  FulfillmentOperationsPanel,
  RequestingDepartmentPanel,
} from "@/features/dashboard/components/FulfillmentDashboardSection";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { FULFILLMENT_PERMISSIONS } from "@/features/fulfillment/permissions";
import { useFulfillmentDashboard } from "@/features/fulfillment/hooks/use-fulfillment";
import type { FulfillmentDashboard } from "@/features/fulfillment/types/fulfillment";
import { INVENTORY_PERMISSIONS } from "@/features/inventory/permissions";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { Button } from "@/components/ui/button";

function DashboardLoadingState() {
  return (
    <section
      aria-busy="true"
      className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-border bg-card p-10 text-center"
    >
      <LoaderCircle
        className="size-6 animate-spin text-muted-foreground"
        aria-hidden="true"
      />
      <p className="mt-3 text-sm text-muted-foreground">
        Loading dashboard...
      </p>
    </section>
  );
}

function DashboardErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <section className="rounded-xl border border-border bg-card px-6 py-12 text-center">
      <span className="mx-auto flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <CircleAlert className="size-5" aria-hidden="true" />
      </span>
      <h2 className="mt-4 text-lg font-semibold">Unable to load dashboard</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
        {message}
      </p>
      <Button
        type="button"
        variant="outline"
        onClick={onRetry}
        className="mt-4 h-10 px-4"
      >
        Try again
      </Button>
    </section>
  );
}

function DashboardRefreshButton({
  isFetching,
  onRefresh,
}: {
  isFetching: boolean;
  onRefresh: () => void;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={onRefresh}
      disabled={isFetching}
      className="h-10 gap-2 px-4"
    >
      <RefreshCw
        className={isFetching ? "size-4 animate-spin" : "size-4"}
        aria-hidden="true"
      />
      {isFetching ? "Refreshing..." : "Refresh"}
    </Button>
  );
}

function StockAndRequisitionActivity({
  dashboard,
  showLinks,
}: {
  dashboard: FulfillmentDashboard;
  showLinks: boolean;
}) {
  return (
    <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
      <StockMovementPanel
        inventory={dashboard.inventory}
        showLink={showLinks}
      />
      <RecentRequisitionsPanel
        inventory={dashboard.inventory}
        showLink={showLinks}
      />
    </div>
  );
}

export default function DashboardPage() {
  const dashboardQuery = useFulfillmentDashboard();
  const { hasPermission } = usePermissions();
  const dashboard = dashboardQuery.data;
  const refreshDashboard = () => void dashboardQuery.refetch();

  if (dashboardQuery.isPending) {
    return (
      <>
        <div className="mb-8">
          <p className="mb-2 text-sm font-medium text-primary">OVERVIEW</p>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Dashboard
          </h2>
        </div>
        <DashboardLoadingState />
      </>
    );
  }

  if (dashboardQuery.isError || !dashboard) {
    return (
      <>
        <div className="mb-8">
          <p className="mb-2 text-sm font-medium text-primary">OVERVIEW</p>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Dashboard
          </h2>
        </div>
        <DashboardErrorState
          message={getApiErrorMessage(
            dashboardQuery.error,
            "The dashboard is temporarily unavailable.",
          )}
          onRetry={() => void dashboardQuery.refetch()}
        />
      </>
    );
  }

  if (dashboard.accessScope === "RequestingDepartment") {
    return (
      <>
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-2 text-sm font-medium text-primary">
              REQUESTING DEPARTMENT
            </p>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Department dashboard
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Read-only fulfillment progress for approved requisitions and
              deliveries owned by your department. Operational delivery
              workspaces are managed by the central processing department.
            </p>
          </div>
          <DashboardRefreshButton
            isFetching={dashboardQuery.isFetching}
            onRefresh={refreshDashboard}
          />
        </div>

        <div className="mb-6">
          <InventoryMetricsGrid inventory={dashboard.inventory} />
        </div>

        <div className="mb-6">
          <RequestingDepartmentPanel dashboard={dashboard} />
        </div>

        <StockAndRequisitionActivity
          dashboard={dashboard}
          showLinks={false}
        />
      </>
    );
  }

  const isGlobal = dashboard.accessScope === "Global";
  const canExploreItems =
    isGlobal && hasPermission(INVENTORY_PERMISSIONS.itemsRead);
  const canOpenQueue =
    !isGlobal && hasPermission(FULFILLMENT_PERMISSIONS.read);

  return (
    <>
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="mb-2 text-sm font-medium text-primary">
            {isGlobal ? "OVERVIEW" : "OPERATIONS"}
          </p>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            {isGlobal ? "Inventory dashboard" : "Processing dashboard"}
          </h2>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            {isGlobal
              ? "Monitor inventory, stock movements, and global fulfillment operations in one place."
              : "Monitor approved requisitions and delivery operations managed by the processing department."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {canExploreItems && (
            <Link
              to="/inventory/items"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <Package size={17} aria-hidden="true" />
              Explore items
            </Link>
          )}
          {canOpenQueue && (
            <Link
              to="/fulfillment"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              <ClipboardList size={17} aria-hidden="true" />
              Open fulfillment queue
            </Link>
          )}
          <DashboardRefreshButton
            isFetching={dashboardQuery.isFetching}
            onRefresh={refreshDashboard}
          />
        </div>
      </div>

      <div className="mb-6">
        <InventoryMetricsGrid inventory={dashboard.inventory} />
      </div>

      <div className="mb-8">
        <FulfillmentOperationsPanel dashboard={dashboard} />
      </div>

      <StockAndRequisitionActivity dashboard={dashboard} showLinks />
    </>
  );
}
