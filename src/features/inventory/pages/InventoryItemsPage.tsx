import { useEffect, useMemo, useState } from "react";
import {
  Archive,
  CheckCircle2,
  CircleAlert,
  LoaderCircle,
  Lock,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";

import CreateInventoryItemForm from "@/features/inventory/components/CreateInventoryItemForm";
import InventoryItemActionDialog, {
  type InventoryItemAction,
} from "@/features/inventory/components/InventoryItemActionDialog";
import InventoryItemDetailsDialog from "@/features/inventory/components/InventoryItemDetailsDialog";
import UpdateInventoryItemForm from "@/features/inventory/components/UpdateInventoryItemForm";
import { useInventoryCategories } from "@/features/inventory/hooks/use-inventory-categories";
import { useInventoryItems } from "@/features/inventory/hooks/use-inventory-items";
import { useUnitsOfMeasure } from "@/features/inventory/hooks/use-units-of-measure";
import { INVENTORY_PERMISSIONS } from "@/features/inventory/permissions";
import type { InventoryItem } from "@/features/inventory/types/inventory-item";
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

const actionSuccessMessages: Record<InventoryItemAction, string> = {
  deactivate: "Inventory item deactivated successfully.",
  restore: "Inventory item restored successfully.",
  "permanent-delete": "Inventory item permanently deleted.",
};

export default function InventoryItemsPage() {
  const { hasPermission } = usePermissions();
  const canRead = hasPermission(INVENTORY_PERMISSIONS.itemsRead);
  const canCreate = hasPermission(INVENTORY_PERMISSIONS.itemsCreate);
  const canUpdate = hasPermission(INVENTORY_PERMISSIONS.itemsUpdate);
  const canDeactivate = hasPermission(INVENTORY_PERMISSIONS.itemsDelete);
  const canRestore = hasPermission(INVENTORY_PERMISSIONS.itemsRestore);
  const canPermanentlyDelete = hasPermission(
    INVENTORY_PERMISSIONS.itemsDeletePermanent,
  );

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<InventoryCatalogStatus>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editItem, setEditItem] = useState<InventoryItem | null>(null);
  const [detailsItemId, setDetailsItemId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{
    item: InventoryItem;
    action: InventoryItemAction;
  } | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const itemsQuery = useInventoryItems({ enabled: canRead });
  const categoriesQuery = useInventoryCategories({ enabled: canRead });
  const unitsQuery = useUnitsOfMeasure({ enabled: canRead });

  const items = useMemo(() => itemsQuery.data ?? [], [itemsQuery.data]);
  const categories = useMemo(
    () => categoriesQuery.data ?? [],
    [categoriesQuery.data],
  );
  const units = useMemo(() => unitsQuery.data ?? [], [unitsQuery.data]);

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );
  const unitById = useMemo(
    () => new Map(units.map((unit) => [unit.id, unit])),
    [units],
  );

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    return items.filter((item) => {
      if (statusFilter === "active" && !item.isActive) {
        return false;
      }

      if (statusFilter === "inactive" && item.isActive) {
        return false;
      }

      if (!query) return true;

      const category = categoryById.get(item.categoryId);
      const unit = unitById.get(item.unitOfMeasureId);

      return (
        item.itemCode.toLowerCase().includes(query) ||
        item.stockNumber.toLowerCase().includes(query) ||
        item.name.toLowerCase().includes(query) ||
        (item.description ?? "").toLowerCase().includes(query) ||
        (category?.code ?? "").toLowerCase().includes(query) ||
        (category?.name ?? "").toLowerCase().includes(query) ||
        (unit?.code ?? "").toLowerCase().includes(query) ||
        (unit?.name ?? "").toLowerCase().includes(query)
      );
    });
  }, [items, search, statusFilter, categoryById, unitById]);

  const activeCount = useMemo(
    () => items.filter((item) => item.isActive).length,
    [items],
  );
  const hasFilters = search.trim() !== "" || statusFilter !== "all";
  const metadataError = categoriesQuery.isError || unitsQuery.isError;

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
    setSuccessMessage("Inventory item created successfully.");
  }

  function handleEditSuccess() {
    setEditItem(null);
    setSuccessMessage("Inventory item updated successfully.");
  }

  function handleActionSuccess(action: InventoryItemAction) {
    setPendingAction(null);
    setSuccessMessage(actionSuccessMessages[action]);
  }

  function getCategoryLabel(categoryId: string) {
    if (categoriesQuery.isPending) return "Loading...";

    return categoryById.get(categoryId)?.name ?? "Unknown category";
  }

  function getUnitLabel(unitOfMeasureId: string) {
    if (unitsQuery.isPending) return "Loading...";

    return unitById.get(unitOfMeasureId)?.name ?? "Unknown unit";
  }

  const loadErrorMessage = itemsQuery.isError
    ? getInventoryErrorMessage(
        itemsQuery.error,
        "Unable to load inventory items.",
      )
    : "";

  if (!canRead) {
    return (
      <section className="space-y-5">
        <div>
          <p className="text-sm font-medium text-primary">INVENTORY</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Inventory Items
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            View and manage the items in your inventory.
          </p>
        </div>

        <div className="flex flex-col items-center rounded-xl border border-border bg-card p-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-medium">
            You do not have permission to view inventory items
          </p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Ask an administrator to grant the inventory.items.read permission to
            access this page.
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
            Inventory Items
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            View and manage the items in your inventory.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCreate && (
            <Button type="button" onClick={() => setIsCreateOpen(true)} className="h-10 gap-2 px-4">
              <Plus className="size-4" aria-hidden="true" />
              Add item
            </Button>
          )}
          <InventorySpreadsheetActions
            resource="items"
            filters={{ search, status: statusFilter }}
            canExport={hasPermission(INVENTORY_PERMISSIONS.itemsRead)}
            canImport={hasPermission(INVENTORY_PERMISSIONS.itemsRead) && canCreate && canUpdate}
            onRefresh={() => void itemsQuery.refetch()}
            isRefreshing={itemsQuery.isFetching}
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

      {metadataError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between dark:text-amber-300"
        >
          <span className="flex items-start gap-2">
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            Some category or unit names could not be loaded.
          </span>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              void categoriesQuery.refetch();
              void unitsQuery.refetch();
            }}
            className="h-8 px-3"
          >
            Retry
          </Button>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card">
        <InventoryCatalogToolbar
          label="items"
          placeholder="Search code, name, or category..."
          search={search}
          onSearchChange={setSearch}
          status={statusFilter}
          onStatusChange={setStatusFilter}
          total={items.length}
          active={activeCount}
          filtered={filteredItems.length}
          isPending={itemsQuery.isPending}
          hasFilters={hasFilters}
          onClear={clearFilters}
        />

        {itemsQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading inventory items...
          </div>
        ) : itemsQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load inventory items</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void itemsQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Package className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters ? "No matching items" : "No inventory items yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try adjusting your search or status filter."
                : "Create an item to begin tracking inventory stock."}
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
                Add item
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
                    Item
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Category
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Unit
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Reorder level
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
                {filteredItems.map((item) => {
                  const category = categoryById.get(item.categoryId);
                  const unit = unitById.get(item.unitOfMeasureId);

                  return (
                    <tr key={item.id} className="hover:bg-muted/30">
                      <th scope="row" className="px-4 py-3 text-left font-normal">
                        <div className="flex min-w-48 items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Package className="size-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium">{item.name}</p>
                            <p className="mt-0.5 font-mono text-xs text-muted-foreground">{item.itemCode}</p>
                            <p className="mt-0.5 text-xs text-muted-foreground">Stock no. {item.stockNumber}</p>
                          </div>
                        </div>
                      </th>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        <span
                          title={
                            category
                              ? `${category.code} — ${category.name}`
                              : undefined
                          }
                        >
                          {getCategoryLabel(item.categoryId)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        <span
                          title={unit ? `${unit.code} — ${unit.name}` : undefined}
                        >
                          {getUnitLabel(item.unitOfMeasureId)}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        {item.reorderLevel}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge isActive={item.isActive} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex justify-end">
                          <InventoryCatalogRowActions
                            name={item.name}
                            onView={() => setDetailsItemId(item.id)}
                            actions={[
                              canUpdate && { label: "Edit item", icon: Pencil, onSelect: () => setEditItem(item) },
                              item.isActive && canDeactivate && { label: "Deactivate item", icon: Archive, destructive: true, onSelect: () => setPendingAction({ item, action: "deactivate" }) },
                              !item.isActive && canRestore && { label: "Restore item", icon: RotateCcw, onSelect: () => setPendingAction({ item, action: "restore" }) },
                              !item.isActive && canPermanentlyDelete && { label: "Permanently delete item", icon: Trash2, destructive: true, onSelect: () => setPendingAction({ item, action: "permanent-delete" }) },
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
              <DialogTitle>Create inventory item</DialogTitle>
              <DialogDescription>
                Enter the item details and select a category and unit of
                measure. Fields marked * are required.
              </DialogDescription>
            </DialogHeader>

            <CreateInventoryItemForm
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={handleCreateSuccess}
            />
          </DialogContent>
        </Dialog>
      )}

      {canUpdate && editItem && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setEditItem(null);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Update inventory item</DialogTitle>
              <DialogDescription>
                Edit the details for {editItem.itemCode}. Fields marked * are
                required.
              </DialogDescription>
            </DialogHeader>

            <UpdateInventoryItemForm
              key={editItem.id}
              item={editItem}
              onCancel={() => setEditItem(null)}
              onSuccess={handleEditSuccess}
            />
          </DialogContent>
        </Dialog>
      )}

      {detailsItemId && (
        <InventoryItemDetailsDialog
          itemId={detailsItemId}
          categories={categories}
          units={units}
          onClose={() => setDetailsItemId(null)}
        />
      )}

      {pendingAction && (
        <InventoryItemActionDialog
          item={pendingAction.item}
          action={pendingAction.action}
          onClose={() => setPendingAction(null)}
          onSuccess={handleActionSuccess}
        />
      )}
    </section>
  );
}
