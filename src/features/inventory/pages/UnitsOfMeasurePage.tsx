import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  LoaderCircle,
  Lock,
  Pencil,
  Plus,
  Ruler,
  Trash2,
} from "lucide-react";

import DeleteUnitOfMeasureDialog from "@/features/inventory/components/DeleteUnitOfMeasureDialog";
import EditUnitOfMeasureDialog from "@/features/inventory/components/EditUnitOfMeasureDialog";
import UnitOfMeasureDetailsDialog from "@/features/inventory/components/UnitOfMeasureDetailsDialog";
import UnitOfMeasureForm from "@/features/inventory/components/UnitOfMeasureForm";
import { useUnitsOfMeasure } from "@/features/inventory/hooks/use-units-of-measure";
import { INVENTORY_PERMISSIONS } from "@/features/inventory/permissions";
import type { UnitOfMeasure } from "@/features/inventory/types/unit-of-measure";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import InventorySpreadsheetActions from "@/features/inventory/components/InventorySpreadsheetActions";
import InventoryCatalogRowActions from "@/features/inventory/components/InventoryCatalogRowActions";
import InventoryCatalogToolbar, { type InventoryCatalogStatus } from "@/features/inventory/components/InventoryCatalogToolbar";

export default function UnitsOfMeasurePage() {
  const { hasPermission } = usePermissions();
  const canRead = hasPermission(INVENTORY_PERMISSIONS.unitsRead);
  const canCreate = hasPermission(INVENTORY_PERMISSIONS.unitsCreate);
  const canUpdate = hasPermission(INVENTORY_PERMISSIONS.unitsUpdate);
  const canDelete = hasPermission(INVENTORY_PERMISSIONS.unitsDelete);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<InventoryCatalogStatus>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editUnitId, setEditUnitId] = useState<string | null>(null);
  const [detailsUnitId, setDetailsUnitId] = useState<string | null>(null);
  const [unitToDelete, setUnitToDelete] = useState<UnitOfMeasure | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const unitsQuery = useUnitsOfMeasure({ enabled: canRead });
  const units = useMemo(() => unitsQuery.data ?? [], [unitsQuery.data]);

  const filteredUnits = useMemo(() => {
    const query = search.trim().toLowerCase();

    const candidates = statusFilter === "all"
      ? units
      : units.filter((entry) => entry.isActive === (statusFilter === "active"));
    if (!query) return candidates;

    return candidates.filter(
      (unit) =>
        unit.code.toLowerCase().includes(query) ||
        unit.name.toLowerCase().includes(query),
    );
  }, [units, search, statusFilter]);

  const activeCount = useMemo(
    () => units.filter((unit) => unit.isActive).length,
    [units],
  );
  const hasFilters = search.trim() !== "" || statusFilter !== "all";

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
  }

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  function handleCreateSuccess() {
    setIsCreateOpen(false);
    setSuccessMessage("Unit of measure created successfully.");
  }

  function handleEditSuccess() {
    setEditUnitId(null);
    setSuccessMessage("Unit of measure updated successfully.");
  }

  function handleDeleteSuccess() {
    setUnitToDelete(null);
    setSuccessMessage("Unit of measure deleted successfully.");
  }

  const loadErrorMessage = unitsQuery.isError
    ? getInventoryErrorMessage(
        unitsQuery.error,
        "Unable to load units of measure.",
      )
    : "";

  if (!canRead) {
    return (
      <section className="space-y-5">
        <div>
          <p className="text-sm font-medium text-primary">INVENTORY</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Units of Measurement
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the units used to measure inventory items.
          </p>
        </div>

        <div className="flex flex-col items-center rounded-xl border border-border bg-card p-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-medium">
            You do not have permission to view units of measure
          </p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Ask an administrator to grant the inventory.units.read permission
            to access this page.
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
            Units of Measurement
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the units used to measure inventory items.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCreate && (
            <Button type="button" onClick={() => setIsCreateOpen(true)} className="h-10 gap-2 px-4">
              <Plus className="size-4" aria-hidden="true" />
              Add unit of measure
            </Button>
          )}
          <InventorySpreadsheetActions
            resource="units-of-measure"
            filters={{ search, status: statusFilter }}
            canExport={hasPermission(INVENTORY_PERMISSIONS.unitsRead)}
            canImport={hasPermission(INVENTORY_PERMISSIONS.unitsRead) && canCreate && canUpdate}
            onRefresh={() => void unitsQuery.refetch()}
            isRefreshing={unitsQuery.isFetching}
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
          label="units of measure"
          placeholder="Search code or name..."
          search={search}
          onSearchChange={setSearch}
          status={statusFilter}
          onStatusChange={setStatusFilter}
          total={units.length}
          active={activeCount}
          filtered={filteredUnits.length}
          isPending={unitsQuery.isPending}
          hasFilters={hasFilters}
          onClear={clearFilters}
        />

        {unitsQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading units of measure...
          </div>
        ) : unitsQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load units of measure</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void unitsQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : filteredUnits.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Ruler className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters ? "No matching units of measure" : "No units yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try a different unit code or name."
                : "Add a unit such as PCS or KG to use it when creating inventory items."}
            </p>
            {hasFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={clearFilters}
                className="mt-4 h-10 px-4"
              >
                Clear search
              </Button>
            ) : canCreate ? (
              <Button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                className="mt-4 h-10 px-4"
              >
                <Plus className="size-4" aria-hidden="true" />
                Add unit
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
                    Unit of measure
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Status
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
                {filteredUnits.map((unit) => (
                  <tr key={unit.id} className="hover:bg-muted/30">
                    <th scope="row" className="px-4 py-3 text-left font-normal">
                      <div className="flex min-w-48 items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Ruler className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium">{unit.name}</p>
                          <p className="mt-0.5 font-mono text-xs text-muted-foreground">{unit.code}</p>
                        </div>
                      </div>
                    </th>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge isActive={unit.isActive} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex justify-end">
                        <InventoryCatalogRowActions
                          name={unit.name}
                          onView={() => setDetailsUnitId(unit.id)}
                          actions={[
                            canUpdate && { label: "Edit unit", icon: Pencil, onSelect: () => setEditUnitId(unit.id) },
                            canDelete && { label: "Delete unit", icon: Trash2, destructive: true, onSelect: () => setUnitToDelete(unit) },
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
              <DialogTitle>Add unit of measure</DialogTitle>
              <DialogDescription>
                Create a unit used to measure inventory items. Fields marked *
                are required.
              </DialogDescription>
            </DialogHeader>

            <UnitOfMeasureForm
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={handleCreateSuccess}
            />
          </DialogContent>
        </Dialog>
      )}

      {editUnitId && (
        <EditUnitOfMeasureDialog
          unitId={editUnitId}
          onClose={() => setEditUnitId(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      {detailsUnitId && (
        <UnitOfMeasureDetailsDialog
          unitId={detailsUnitId}
          onClose={() => setDetailsUnitId(null)}
        />
      )}

      {unitToDelete && (
        <DeleteUnitOfMeasureDialog
          unit={unitToDelete}
          onClose={() => setUnitToDelete(null)}
          onSuccess={handleDeleteSuccess}
        />
      )}
    </section>
  );
}
