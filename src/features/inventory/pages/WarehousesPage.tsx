import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  LoaderCircle,
  Lock,
  Pencil,
  Plus,
  Power,
  Trash2,
  Warehouse,
} from "lucide-react";

import DeleteWarehouseDialog from "@/features/inventory/components/DeleteWarehouseDialog";
import InventorySpreadsheetActions from "@/features/inventory/components/InventorySpreadsheetActions";
import InventoryCatalogRowActions from "@/features/inventory/components/InventoryCatalogRowActions";
import InventoryCatalogToolbar, { type InventoryCatalogStatus } from "@/features/inventory/components/InventoryCatalogToolbar";
import EditWarehouseDialog from "@/features/inventory/components/EditWarehouseDialog";
import WarehouseDetailsDialog from "@/features/inventory/components/WarehouseDetailsDialog";
import WarehouseForm from "@/features/inventory/components/WarehouseForm";
import WarehouseStatusDialog from "@/features/inventory/components/WarehouseStatusDialog";
import { useWarehouses } from "@/features/inventory/hooks/use-warehouses";
import { INVENTORY_PERMISSIONS } from "@/features/inventory/permissions";
import type { Warehouse as WarehouseModel } from "@/features/inventory/types/warehouse";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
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

export default function WarehousesPage() {
  const { hasPermission } = usePermissions();
  const canRead = hasPermission(INVENTORY_PERMISSIONS.warehousesRead);
  const canCreate = hasPermission(INVENTORY_PERMISSIONS.warehousesCreate);
  const canUpdate = hasPermission(INVENTORY_PERMISSIONS.warehousesUpdate);
  const canDelete = hasPermission(INVENTORY_PERMISSIONS.warehousesDelete);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<InventoryCatalogStatus>("all");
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
      <section className="space-y-5">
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
    <section className="space-y-5">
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

        <div className="flex flex-wrap items-center gap-2">
          {canCreate && (
            <Button type="button" onClick={() => setIsCreateOpen(true)} className="h-10 gap-2 px-4">
              <Plus className="size-4" aria-hidden="true" />
              Add warehouse
            </Button>
          )}
          <InventorySpreadsheetActions
            resource="warehouses"
            filters={{ search, status: statusFilter }}
            canExport={hasPermission(INVENTORY_PERMISSIONS.warehousesRead)}
            canImport={hasPermission(INVENTORY_PERMISSIONS.warehousesRead) && canCreate && canUpdate}
            onRefresh={() => void warehousesQuery.refetch()}
            isRefreshing={warehousesQuery.isFetching}
            onSuccess={setSuccessMessage}
          />
        </div>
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
        <InventoryCatalogToolbar
          label="warehouses"
          placeholder="Search code, name, or description..."
          search={search}
          onSearchChange={setSearch}
          status={statusFilter}
          onStatusChange={setStatusFilter}
          total={warehouses.length}
          active={activeCount}
          filtered={filteredWarehouses.length}
          isPending={warehousesQuery.isPending}
          hasFilters={hasFilters}
          onClear={clearFilters}
        />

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
                    Warehouse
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
                    <th scope="row" className="px-4 py-3 text-left font-normal">
                      <div className="flex min-w-48 items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Warehouse className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium">{warehouse.name}</p>
                          <p className="mt-0.5 font-mono text-xs text-muted-foreground">{warehouse.code}</p>
                        </div>
                      </div>
                    </th>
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
                      <div className="flex justify-end">
                        <InventoryCatalogRowActions
                          name={warehouse.name}
                          onView={() => setDetailsWarehouseId(warehouse.id)}
                          actions={[
                            canUpdate && { label: "Edit warehouse", icon: Pencil, onSelect: () => setEditWarehouseId(warehouse.id) },
                            canUpdate && { label: warehouse.isActive ? "Deactivate warehouse" : "Activate warehouse", icon: Power, destructive: warehouse.isActive, onSelect: () => setStatusWarehouse(warehouse) },
                            canDelete && { label: "Delete warehouse", icon: Trash2, destructive: true, onSelect: () => setWarehouseToDelete(warehouse) },
                          ]}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {canCreate && isCreateOpen && (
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
