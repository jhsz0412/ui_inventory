import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  CircleOff,
  Eye,
  LoaderCircle,
  Lock,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  Trash2,
  Warehouse,
} from "lucide-react";

import DeleteWarehouseDialog from "@/features/inventory/components/DeleteWarehouseDialog";
import EditWarehouseDialog from "@/features/inventory/components/EditWarehouseDialog";
import WarehouseDetailsDialog from "@/features/inventory/components/WarehouseDetailsDialog";
import WarehouseForm from "@/features/inventory/components/WarehouseForm";
import WarehouseStatusDialog from "@/features/inventory/components/WarehouseStatusDialog";
import { useWarehouses } from "@/features/inventory/hooks/use-warehouses";
import { INVENTORY_PERMISSIONS } from "@/features/inventory/permissions";
import type { Warehouse as WarehouseModel } from "@/features/inventory/types/warehouse";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import StatCard from "@/features/organization/shared/components/StatCard";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "active" | "inactive";

const filterSelectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto";

export default function WarehousesPage() {
  const { hasPermission } = usePermissions();
  const canRead = hasPermission(INVENTORY_PERMISSIONS.warehousesRead);
  const canCreate = hasPermission(INVENTORY_PERMISSIONS.warehousesCreate);
  const canUpdate = hasPermission(INVENTORY_PERMISSIONS.warehousesUpdate);
  const canDelete = hasPermission(INVENTORY_PERMISSIONS.warehousesDelete);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editWarehouseId, setEditWarehouseId] = useState<string | null>(null);
  const [detailsWarehouseId, setDetailsWarehouseId] = useState<string | null>(
    null,
  );
  const [statusWarehouse, setStatusWarehouse] =
    useState<WarehouseModel | null>(null);
  const [warehouseToDelete, setWarehouseToDelete] =
    useState<WarehouseModel | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const warehousesQuery = useWarehouses({ enabled: canRead });
  const warehouses = useMemo(
    () => warehousesQuery.data ?? [],
    [warehousesQuery.data],
  );

  const filteredWarehouses = useMemo(() => {
    const query = search.trim().toLowerCase();

    return warehouses.filter((warehouse) => {
      if (statusFilter === "active" && !warehouse.isActive) {
        return false;
      }

      if (statusFilter === "inactive" && warehouse.isActive) {
        return false;
      }

      if (!query) return true;

      return (
        warehouse.code.toLowerCase().includes(query) ||
        warehouse.name.toLowerCase().includes(query) ||
        (warehouse.description ?? "").toLowerCase().includes(query)
      );
    });
  }, [warehouses, search, statusFilter]);

  const activeCount = useMemo(
    () => warehouses.filter((warehouse) => warehouse.isActive).length,
    [warehouses],
  );
  const inactiveCount = warehouses.length - activeCount;
  const hasFilters = search.trim() !== "" || statusFilter !== "all";

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
  }

  function handleCreateSuccess() {
    setIsCreateOpen(false);
    setSuccessMessage("Warehouse created successfully.");
  }

  function handleEditSuccess() {
    setEditWarehouseId(null);
    setSuccessMessage("Warehouse updated successfully.");
  }

  function handleStatusSuccess(isActive: boolean) {
    setStatusWarehouse(null);
    setSuccessMessage(
      isActive
        ? "Warehouse activated successfully."
        : "Warehouse deactivated successfully.",
    );
  }

  function handleDeleteSuccess() {
    setWarehouseToDelete(null);
    setSuccessMessage("Warehouse deleted successfully.");
  }

  const loadErrorMessage = warehousesQuery.isError
    ? getInventoryErrorMessage(
        warehousesQuery.error,
        "Unable to load warehouses.",
      )
    : "";

  if (!canRead) {
    return (
      <section className="space-y-6">
        <div>
          <p className="text-sm font-medium text-primary">INVENTORY</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Warehouse Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the warehouses used to store inventory.
          </p>
        </div>

        <div className="flex flex-col items-center rounded-xl border border-border bg-card p-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-medium">
            You do not have permission to view warehouses
          </p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Ask an administrator to grant the inventory.warehouses.read
            permission to access this page.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">INVENTORY</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Warehouse Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the warehouses used to store inventory.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canCreate && (
            <Button
              onClick={() => setIsCreateOpen(true)}
              className="h-10 px-4"
            >
              <Plus className="size-4" aria-hidden="true" />
              Create warehouse
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => void warehousesQuery.refetch()}
            disabled={warehousesQuery.isFetching}
            className="h-10 px-4"
          >
            <RefreshCw
              className={cn(
                "size-4",
                warehousesQuery.isFetching && "animate-spin",
              )}
              aria-hidden="true"
            />
            {warehousesQuery.isFetching ? "Refreshing..." : "Refresh"}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Total warehouses"
          value={warehousesQuery.isSuccess ? warehouses.length : "—"}
          icon={Warehouse}
        />
        <StatCard
          label="Active"
          value={warehousesQuery.isSuccess ? activeCount : "—"}
          icon={CheckCircle2}
          valueClassName="text-emerald-700 dark:text-emerald-400"
        />
        <StatCard
          label="Inactive"
          value={warehousesQuery.isSuccess ? inactiveCount : "—"}
          icon={CircleOff}
          valueClassName="text-muted-foreground"
        />
      </div>

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-semibold">Warehouse directory</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {warehousesQuery.isPending
                  ? "Loading warehouses..."
                  : `${filteredWarehouses.length} of ${warehouses.length} warehouses`}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative">
                <label htmlFor="warehouse-search" className="sr-only">
                  Search warehouses by code, name, or description
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="warehouse-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search code, name, description..."
                  className="h-10 pl-9 sm:w-72"
                />
              </div>

              <div>
                <label htmlFor="warehouse-status-filter" className="sr-only">
                  Filter warehouses by status
                </label>
                <select
                  id="warehouse-status-filter"
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value as StatusFilter)
                  }
                  className={filterSelectClassName}
                >
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {warehousesQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading warehouses...
          </div>
        ) : warehousesQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load warehouses</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void warehousesQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : filteredWarehouses.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Warehouse className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters ? "No matching warehouses" : "No warehouses yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try adjusting your search or status filter."
                : "Create a warehouse to begin storing inventory."}
            </p>
            {hasFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={clearFilters}
                className="mt-4 h-10 px-4"
              >
                Clear filters
              </Button>
            ) : canCreate ? (
              <Button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                className="mt-4 h-10 px-4"
              >
                <Plus className="size-4" aria-hidden="true" />
                Create warehouse
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Warehouse code
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Warehouse name
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Description
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Created date
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 text-right font-medium"
                  >
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filteredWarehouses.map((warehouse) => (
                  <tr key={warehouse.id} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {warehouse.code}
                    </td>
                    <td className="px-4 py-3">{warehouse.name}</td>
                    <td
                      className="max-w-md truncate px-4 py-3 text-muted-foreground"
                      title={warehouse.description ?? ""}
                    >
                      {warehouse.description || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge isActive={warehouse.isActive} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDateTime(warehouse.createdAtUtc)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setDetailsWarehouseId(warehouse.id)}
                          aria-label={`View details for ${warehouse.name}`}
                          title="View details"
                          className="text-muted-foreground"
                        >
                          <Eye className="size-4" aria-hidden="true" />
                        </Button>

                        {canUpdate && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setEditWarehouseId(warehouse.id)}
                            aria-label={`Edit ${warehouse.name}`}
                            title="Edit warehouse"
                            className="text-muted-foreground"
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                          </Button>
                        )}

                        {canUpdate && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setStatusWarehouse(warehouse)}
                            aria-label={
                              warehouse.isActive
                                ? `Deactivate ${warehouse.name}`
                                : `Activate ${warehouse.name}`
                            }
                            title={
                              warehouse.isActive
                                ? "Deactivate warehouse"
                                : "Activate warehouse"
                            }
                            className={cn(
                              warehouse.isActive
                                ? "text-amber-700 hover:bg-amber-500/10 hover:text-amber-700 dark:text-amber-400"
                                : "text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400",
                            )}
                          >
                            <Power className="size-4" aria-hidden="true" />
                          </Button>
                        )}

                        {canDelete && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setWarehouseToDelete(warehouse)}
                            aria-label={`Delete ${warehouse.name}`}
                            title="Delete warehouse"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </Button>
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

      {isCreateOpen && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setIsCreateOpen(false);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create warehouse</DialogTitle>
              <DialogDescription>
                Add a warehouse for storing inventory. Fields marked * are
                required.
              </DialogDescription>
            </DialogHeader>

            <WarehouseForm
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={handleCreateSuccess}
            />
          </DialogContent>
        </Dialog>
      )}

      {editWarehouseId && (
        <EditWarehouseDialog
          warehouseId={editWarehouseId}
          onClose={() => setEditWarehouseId(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      {detailsWarehouseId && (
        <WarehouseDetailsDialog
          warehouseId={detailsWarehouseId}
          onClose={() => setDetailsWarehouseId(null)}
        />
      )}

      {statusWarehouse && (
        <WarehouseStatusDialog
          warehouse={statusWarehouse}
          onClose={() => setStatusWarehouse(null)}
          onSuccess={handleStatusSuccess}
        />
      )}

      {warehouseToDelete && (
        <DeleteWarehouseDialog
          warehouse={warehouseToDelete}
          onClose={() => setWarehouseToDelete(null)}
          onSuccess={handleDeleteSuccess}
        />
      )}
    </section>
  );
}
