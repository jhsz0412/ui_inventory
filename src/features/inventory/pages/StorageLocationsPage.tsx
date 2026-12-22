import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  CircleAlert,
  LoaderCircle,
  Lock,
  MapPin,
  Pencil,
  Plus,
  Power,
  Trash2,
} from "lucide-react";

import DeleteStorageLocationDialog from "@/features/inventory/components/DeleteStorageLocationDialog";
import InventorySpreadsheetActions from "@/features/inventory/components/InventorySpreadsheetActions";
import InventoryCatalogRowActions from "@/features/inventory/components/InventoryCatalogRowActions";
import InventoryCatalogToolbar, { type InventoryCatalogStatus } from "@/features/inventory/components/InventoryCatalogToolbar";
import EditStorageLocationDialog from "@/features/inventory/components/EditStorageLocationDialog";
import StorageLocationDetailsDialog from "@/features/inventory/components/StorageLocationDetailsDialog";
import StorageLocationForm from "@/features/inventory/components/StorageLocationForm";
import StorageLocationStatusDialog from "@/features/inventory/components/StorageLocationStatusDialog";
import { useStorageLocations } from "@/features/inventory/hooks/use-storage-locations";
import { useWarehouses } from "@/features/inventory/hooks/use-warehouses";
import { INVENTORY_PERMISSIONS } from "@/features/inventory/permissions";
import type { StorageLocation } from "@/features/inventory/types/storage-location";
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

const filterSelectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto";

export default function StorageLocationsPage() {
  const { hasPermission } = usePermissions();
  const canRead = hasPermission(INVENTORY_PERMISSIONS.storageLocationsRead);
  const canCreate = hasPermission(INVENTORY_PERMISSIONS.storageLocationsCreate);
  const canUpdate = hasPermission(INVENTORY_PERMISSIONS.storageLocationsUpdate);
  const canManage = hasPermission(INVENTORY_PERMISSIONS.storageLocationsManage);
  const canDelete = hasPermission(INVENTORY_PERMISSIONS.storageLocationsDelete);
  const canReadWarehouses = hasPermission(
    INVENTORY_PERMISSIONS.warehousesRead,
  );

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<InventoryCatalogStatus>("all");
  const [warehouseFilter, setWarehouseFilter] = useState("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editLocationId, setEditLocationId] = useState<string | null>(null);
  const [detailsLocationId, setDetailsLocationId] = useState<string | null>(
    null,
  );
  const [statusLocation, setStatusLocation] =
    useState<StorageLocation | null>(null);
  const [locationToDelete, setLocationToDelete] =
    useState<StorageLocation | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const warehousesQuery = useWarehouses({
    enabled: canRead && canReadWarehouses,
  });

  const locationsQuery = useStorageLocations({
    warehouseId: warehouseFilter === "all" ? undefined : warehouseFilter,
    enabled: canRead && canReadWarehouses,
  });

  const warehouses = useMemo(
    () => warehousesQuery.data ?? [],
    [warehousesQuery.data],
  );
  const locations = useMemo(
    () => locationsQuery.data ?? [],
    [locationsQuery.data],
  );

  const warehouseById = useMemo(
    () => new Map(warehouses.map((warehouse) => [warehouse.id, warehouse])),
    [warehouses],
  );

  const filteredLocations = useMemo(() => {
    const query = search.trim().toLowerCase();

    return locations.filter((location) => {
      if (statusFilter === "active" && !location.isActive) {
        return false;
      }

      if (statusFilter === "inactive" && location.isActive) {
        return false;
      }

      if (!query) return true;

      return (
        location.code.toLowerCase().includes(query) ||
        location.name.toLowerCase().includes(query)
      );
    });
  }, [locations, search, statusFilter]);

  const activeCount = useMemo(
    () => locations.filter((location) => location.isActive).length,
    [locations],
  );
  const hasFilters =
    search.trim() !== "" ||
    statusFilter !== "all" ||
    warehouseFilter !== "all";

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
    setWarehouseFilter("all");
  }

  function handleCreateSuccess() {
    setIsCreateOpen(false);
    setSuccessMessage("Storage location created successfully.");
  }

  function handleEditSuccess() {
    setEditLocationId(null);
    setSuccessMessage("Storage location updated successfully.");
  }

  function handleStatusSuccess(isActive: boolean) {
    setStatusLocation(null);
    setSuccessMessage(
      isActive
        ? "Storage location activated successfully."
        : "Storage location deactivated successfully.",
    );
  }

  function handleDeleteSuccess() {
    setLocationToDelete(null);
    setSuccessMessage("Storage location deleted successfully.");
  }

  function getWarehouseLabel(warehouseId: string) {
    if (warehousesQuery.isPending) return "Loading...";

    const warehouse = warehouseById.get(warehouseId);

    return warehouse
      ? `${warehouse.code} — ${warehouse.name}`
      : "Unknown warehouse";
  }

  const loadErrorMessage = locationsQuery.isError
    ? getInventoryErrorMessage(
        locationsQuery.error,
        "Unable to load storage locations.",
      )
    : "";

  const warehouseErrorMessage = warehousesQuery.isError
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
            Storage Locations
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage storage areas and locations within your warehouses.
          </p>
        </div>

        <div className="flex flex-col items-center rounded-xl border border-border bg-card p-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-medium">
            You do not have permission to view storage locations
          </p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Ask an administrator to grant the
            inventory.storage-locations.read permission to access this page.
          </p>
        </div>
      </section>
    );
  }

  if (!canReadWarehouses) {
    return (
      <section className="space-y-5">
        <div>
          <p className="text-sm font-medium text-primary">INVENTORY</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Storage Locations
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage storage areas and locations within your warehouses.
          </p>
        </div>

        <div className="flex flex-col items-center rounded-xl border border-border bg-card p-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-medium">
            Warehouse access is required
          </p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Storage locations are organised by warehouse. Ask an administrator
            to grant the inventory.warehouses.read permission so locations can
            be listed and associated with their warehouse.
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
            Storage Locations
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage storage areas and locations within your warehouses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCreate && (
            <Button type="button" onClick={() => setIsCreateOpen(true)} className="h-10 gap-2 px-4">
              <Plus className="size-4" aria-hidden="true" />
              Add storage location
            </Button>
          )}
          <InventorySpreadsheetActions
            resource="storage-locations"
            filters={{ search, status: statusFilter, warehouseCode: warehouseById.get(warehouseFilter)?.code }}
            canExport={hasPermission(INVENTORY_PERMISSIONS.storageLocationsRead)}
            canImport={hasPermission(INVENTORY_PERMISSIONS.storageLocationsRead) && canCreate && canUpdate}
            onRefresh={() => {
              void locationsQuery.refetch();
              void warehousesQuery.refetch();
            }}
            isRefreshing={locationsQuery.isFetching}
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

      {warehouseErrorMessage && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between dark:text-amber-300"
        >
          <span className="flex items-start gap-2">
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            {warehouseErrorMessage}
          </span>
          <Button
            type="button"
            variant="outline"
            onClick={() => void warehousesQuery.refetch()}
            className="h-8 px-3"
          >
            Retry
          </Button>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card">
        <InventoryCatalogToolbar
          label="storage locations"
          placeholder="Search code or name..."
          search={search}
          onSearchChange={setSearch}
          status={statusFilter}
          onStatusChange={setStatusFilter}
          total={locations.length}
          active={activeCount}
          filtered={filteredLocations.length}
          isPending={locationsQuery.isPending}
          hasFilters={hasFilters}
          onClear={clearFilters}
        >
          <div>
            <label
              htmlFor="storage-location-warehouse-filter"
              className="sr-only"
            >
              Filter storage locations by warehouse
            </label>
            <select
              id="storage-location-warehouse-filter"
              value={warehouseFilter}
              onChange={(event) =>
                setWarehouseFilter(event.target.value)
              }
              disabled={warehousesQuery.isPending}
              className={filterSelectClassName}
            >
              <option value="all">All warehouses</option>
              {warehouses.map((warehouse) => (
                <option key={warehouse.id} value={warehouse.id}>
                  {warehouse.code} — {warehouse.name}
                  {warehouse.isActive ? "" : " (Inactive)"}
                </option>
              ))}
            </select>
          </div>
        </InventoryCatalogToolbar>

        {locationsQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading storage locations...
          </div>
        ) : locationsQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load storage locations</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void locationsQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : filteredLocations.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <MapPin className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters
                ? "No matching storage locations"
                : "No storage locations yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try adjusting your search, warehouse, or status filter."
                : "Create a storage location to begin organising inventory within a warehouse."}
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
                Create storage location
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
                    Storage location
                  </th>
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
                {filteredLocations.map((location) => {
                  const warehouse = warehouseById.get(location.warehouseId);

                  return (
                    <tr key={location.id} className="hover:bg-muted/30">
                      <th scope="row" className="px-4 py-3 text-left font-normal">
                        <div className="flex min-w-48 items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <MapPin className="size-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium">{location.name}</p>
                            <p className="mt-0.5 font-mono text-xs text-muted-foreground">{location.code}</p>
                          </div>
                        </div>
                      </th>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        <span
                          title={
                            warehouse
                              ? `${warehouse.code} — ${warehouse.name}`
                              : undefined
                          }
                        >
                          {getWarehouseLabel(location.warehouseId)}
                        </span>
                      </td>
                      <td
                        className="max-w-md truncate px-4 py-3 text-muted-foreground"
                        title={location.description ?? ""}
                      >
                        {location.description || "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge isActive={location.isActive} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {formatDateTime(location.createdAtUtc)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex justify-end">
                          <InventoryCatalogRowActions
                            name={location.name}
                            onView={() => setDetailsLocationId(location.id)}
                            actions={[
                              canUpdate && { label: "Edit location", icon: Pencil, onSelect: () => setEditLocationId(location.id) },
                              canManage && { label: location.isActive ? "Deactivate location" : "Activate location", icon: Power, destructive: location.isActive, onSelect: () => setStatusLocation(location) },
                              canDelete && { label: "Delete location", icon: Trash2, destructive: true, onSelect: () => setLocationToDelete(location) },
                            ]}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
              <DialogTitle>Create storage location</DialogTitle>
              <DialogDescription>
                Add a storage location to an active warehouse. Fields marked *
                are required.
              </DialogDescription>
            </DialogHeader>

            <StorageLocationForm
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={handleCreateSuccess}
            />
          </DialogContent>
        </Dialog>
      )}

      {editLocationId && (
        <EditStorageLocationDialog
          locationId={editLocationId}
          onClose={() => setEditLocationId(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      {detailsLocationId && (
        <StorageLocationDetailsDialog
          locationId={detailsLocationId}
          warehouses={warehouses}
          onClose={() => setDetailsLocationId(null)}
        />
      )}

      {statusLocation && (
        <StorageLocationStatusDialog
          location={statusLocation}
          warehouses={warehouses}
          onClose={() => setStatusLocation(null)}
          onSuccess={handleStatusSuccess}
        />
      )}

      {locationToDelete && (
        <DeleteStorageLocationDialog
          location={locationToDelete}
          onClose={() => setLocationToDelete(null)}
          onSuccess={handleDeleteSuccess}
        />
      )}
    </section>
  );
}
