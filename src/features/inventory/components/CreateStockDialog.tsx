import { useEffect, useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useForm, useWatch, type SubmitHandler } from "react-hook-form";

import { createInventoryStock } from "@/features/inventory/api/inventory-api";
import StockStatusBadge from "@/features/inventory/components/StockStatusBadge";
import { useInventoryCategories } from "@/features/inventory/hooks/use-inventory-categories";
import {
  inventoryItemsQueryKey,
  useInventoryItems,
} from "@/features/inventory/hooks/use-inventory-items";
import {
  inventoryStockCardQueryKey,
  inventoryStockQueryKey,
} from "@/features/inventory/hooks/use-inventory-stock";
import { useStorageLocations } from "@/features/inventory/hooks/use-storage-locations";
import { useUnitsOfMeasure } from "@/features/inventory/hooks/use-units-of-measure";
import { useWarehouses } from "@/features/inventory/hooks/use-warehouses";
import {
  createStockSchema,
  type CreateStockFormValues,
} from "@/features/inventory/schemas/stock-schema";
import type { InventoryStockStatus } from "@/features/inventory/types/inventory-stock";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type CreateStockDialogProps = {
  onClose: () => void;
  onSuccess: () => void;
};

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <p role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}

export default function CreateStockDialog({
  onClose,
  onSuccess,
}: CreateStockDialogProps) {
  const queryClient = useQueryClient();
  const itemsQuery = useInventoryItems();
  const categoriesQuery = useInventoryCategories();
  const unitsQuery = useUnitsOfMeasure();
  const warehousesQuery = useWarehouses();

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateStockFormValues>({
    resolver: zodResolver(createStockSchema),
    defaultValues: {
      inventoryItemId: "",
      warehouseId: "",
      storageLocationId: "",
      quantityOnHand: undefined,
      reorderLevel: undefined,
      remarks: "",
    },
  });

  const selectedItemId = useWatch({
    control,
    name: "inventoryItemId",
  });
  const selectedWarehouseId = useWatch({
    control,
    name: "warehouseId",
  });
  const enteredQuantity = useWatch({
    control,
    name: "quantityOnHand",
  });
  const enteredReorderLevel = useWatch({
    control,
    name: "reorderLevel",
  });

  const items = useMemo(() => itemsQuery.data ?? [], [itemsQuery.data]);
  const categories = useMemo(
    () => categoriesQuery.data ?? [],
    [categoriesQuery.data],
  );
  const units = useMemo(
    () => unitsQuery.data ?? [],
    [unitsQuery.data],
  );
  const warehouses = useMemo(
    () => warehousesQuery.data ?? [],
    [warehousesQuery.data],
  );

  const activeItems = useMemo(
    () => items.filter((item) => item.isActive),
    [items],
  );
  const activeWarehouses = useMemo(
    () => warehouses.filter((warehouse) => warehouse.isActive),
    [warehouses],
  );

  const locationsQuery = useStorageLocations({
    warehouseId: selectedWarehouseId || undefined,
    enabled: Boolean(selectedWarehouseId),
  });

  const activeLocations = useMemo(
    () =>
      (locationsQuery.data ?? []).filter((location) => location.isActive),
    [locationsQuery.data],
  );

  const selectedItem =
    items.find((item) => item.id === selectedItemId) ?? null;
  const selectedCategory = selectedItem
    ? categories.find((category) => category.id === selectedItem.categoryId) ??
      null
    : null;
  const selectedUnit = selectedItem
    ? units.find((unit) => unit.id === selectedItem.unitOfMeasureId) ?? null
    : null;

  const categoryLabel = selectedItem
    ? selectedCategory
      ? `${selectedCategory.code} — ${selectedCategory.name}`
      : categoriesQuery.isPending
        ? "Loading..."
        : "Unknown category"
    : "";
  const unitLabel = selectedItem
    ? selectedUnit
      ? `${selectedUnit.code} — ${selectedUnit.name}`
      : unitsQuery.isPending
        ? "Loading..."
        : "Unknown unit"
    : "";

  // Selecting an item pre-fills the reorder level from the item master.
  useEffect(() => {
    if (!selectedItemId) return;

    const item = items.find((candidate) => candidate.id === selectedItemId);

    if (item) {
      setValue("reorderLevel", item.reorderLevel, {
        shouldValidate: true,
      });
    }
  }, [selectedItemId, items, setValue]);

  // Changing the warehouse invalidates the previously selected location.
  useEffect(() => {
    setValue("storageLocationId", "");
  }, [selectedWarehouseId, setValue]);

  const previewStatus: InventoryStockStatus | null =
    !Number.isFinite(enteredQuantity) || !Number.isFinite(enteredReorderLevel)
      ? null
      : enteredQuantity <= 0
        ? "OutOfStock"
        : enteredReorderLevel > 0 && enteredQuantity <= enteredReorderLevel
          ? "LowStock"
          : "InStock";

  const createMutation = useMutation({
    mutationFn: (values: CreateStockFormValues) =>
      createInventoryStock({
        inventoryItemId: values.inventoryItemId,
        storageLocationId: values.storageLocationId,
        quantityOnHand: values.quantityOnHand,
        reorderLevel: values.reorderLevel,
        remarks: values.remarks.trim() || null,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: inventoryStockQueryKey }),
        queryClient.invalidateQueries({
          queryKey: inventoryStockCardQueryKey,
        }),
        queryClient.invalidateQueries({ queryKey: inventoryItemsQueryKey }),
      ]);

      onSuccess();
    },
  });

  const onSubmit: SubmitHandler<CreateStockFormValues> = (values) => {
    createMutation.mutate(values);
  };

  const isBusy = createMutation.isPending || isSubmitting;
  const formError = createMutation.isError
    ? getInventoryErrorMessage(
        createMutation.error,
        "Unable to create stock.",
      )
    : "";

  const itemsError = itemsQuery.isError
    ? getInventoryErrorMessage(
        itemsQuery.error,
        "Unable to load inventory items.",
      )
    : "";
  const warehousesError = warehousesQuery.isError
    ? getInventoryErrorMessage(
        warehousesQuery.error,
        "Unable to load warehouses.",
      )
    : "";
  const locationsError = locationsQuery.isError
    ? getInventoryErrorMessage(
        locationsQuery.error,
        "Unable to load storage locations.",
      )
    : "";

  const hasActiveItem = activeItems.length > 0;
  const hasActiveWarehouse = activeWarehouses.length > 0;
  const hasActiveLocation = activeLocations.length > 0;

  const canSubmit =
    !isBusy &&
    !itemsQuery.isError &&
    !warehousesQuery.isError &&
    !locationsQuery.isError &&
    hasActiveItem &&
    hasActiveWarehouse &&
    hasActiveLocation;

  return (
    <Dialog
      open
      disablePointerDismissal={createMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !createMutation.isPending) onClose();
      }}
    >
      <DialogContent showCloseButton={!createMutation.isPending}>
        <DialogHeader>
          <DialogTitle>New stock</DialogTitle>
          <DialogDescription>
            Record the opening stock for an inventory item at a storage
            location. Category and unit of measure come from the selected item.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="create-stock-item">
              Inventory item{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <select
              id="create-stock-item"
              {...register("inventoryItemId")}
              className={selectClassName}
              disabled={itemsQuery.isPending || itemsQuery.isError}
              aria-required="true"
              aria-invalid={Boolean(errors.inventoryItemId)}
            >
              <option value="">
                {itemsQuery.isPending
                  ? "Loading inventory items..."
                  : "Select an inventory item"}
              </option>
              {activeItems.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.itemCode} — {item.name}
                </option>
              ))}
            </select>
            <FieldError message={errors.inventoryItemId?.message} />
            {itemsError && (
              <p role="alert" className="text-sm text-destructive">
                {itemsError}
              </p>
            )}
            {!itemsQuery.isPending &&
              !itemsQuery.isError &&
              !hasActiveItem && (
                <p className="text-sm text-muted-foreground">
                  No active inventory items are available. Create or activate an
                  item first.
                </p>
              )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="create-stock-category">Category</Label>
              <Input
                id="create-stock-category"
                value={categoryLabel}
                disabled
                readOnly
                className="h-10"
                placeholder="Auto-filled from item"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="create-stock-unit">Unit of measure</Label>
              <Input
                id="create-stock-unit"
                value={unitLabel}
                disabled
                readOnly
                className="h-10"
                placeholder="Auto-filled from item"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="create-stock-warehouse">
                Warehouse{" "}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              </Label>
              <select
                id="create-stock-warehouse"
                {...register("warehouseId")}
                className={selectClassName}
                disabled={
                  warehousesQuery.isPending || warehousesQuery.isError
                }
                aria-required="true"
                aria-invalid={Boolean(errors.warehouseId)}
              >
                <option value="">
                  {warehousesQuery.isPending
                    ? "Loading warehouses..."
                    : "Select a warehouse"}
                </option>
                {activeWarehouses.map((warehouse) => (
                  <option key={warehouse.id} value={warehouse.id}>
                    {warehouse.code} — {warehouse.name}
                  </option>
                ))}
              </select>
              <FieldError message={errors.warehouseId?.message} />
              {warehousesError && (
                <p role="alert" className="text-sm text-destructive">
                  {warehousesError}
                </p>
              )}
              {!warehousesQuery.isPending &&
                !warehousesQuery.isError &&
                !hasActiveWarehouse && (
                  <p className="text-sm text-muted-foreground">
                    No active warehouses are available.
                  </p>
                )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="create-stock-location">
                Storage location{" "}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              </Label>
              <select
                id="create-stock-location"
                {...register("storageLocationId")}
                className={selectClassName}
                disabled={
                  !selectedWarehouseId ||
                  locationsQuery.isPending ||
                  locationsQuery.isError
                }
                aria-required="true"
                aria-invalid={Boolean(errors.storageLocationId)}
              >
                <option value="">
                  {!selectedWarehouseId
                    ? "Select a warehouse first"
                    : locationsQuery.isPending
                      ? "Loading storage locations..."
                      : "Select a storage location"}
                </option>
                {activeLocations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.code} — {location.name}
                  </option>
                ))}
              </select>
              <FieldError message={errors.storageLocationId?.message} />
              {locationsError && (
                <p role="alert" className="text-sm text-destructive">
                  {locationsError}
                </p>
              )}
              {selectedWarehouseId &&
                !locationsQuery.isPending &&
                !locationsQuery.isError &&
                !hasActiveLocation && (
                  <p className="text-sm text-muted-foreground">
                    No active storage locations are available for this
                    warehouse.
                  </p>
                )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="create-stock-quantity">
                Quantity on hand{" "}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              </Label>
              <Input
                id="create-stock-quantity"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                {...register("quantityOnHand", { valueAsNumber: true })}
                aria-required="true"
                aria-invalid={Boolean(errors.quantityOnHand)}
                className="h-10"
                placeholder="e.g. 50"
              />
              <FieldError message={errors.quantityOnHand?.message} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="create-stock-reorder">
                Reorder level{" "}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              </Label>
              <Input
                id="create-stock-reorder"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                {...register("reorderLevel", { valueAsNumber: true })}
                aria-required="true"
                aria-invalid={Boolean(errors.reorderLevel)}
                className="h-10"
                placeholder="e.g. 10"
              />
              <FieldError message={errors.reorderLevel?.message} />
              <p className="text-xs text-muted-foreground">
                Pre-filled from the item. Saving updates the item&apos;s
                reorder level.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="create-stock-remarks">Remarks</Label>
            <textarea
              id="create-stock-remarks"
              {...register("remarks")}
              rows={2}
              maxLength={500}
              aria-invalid={Boolean(errors.remarks)}
              className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30"
              placeholder="Optional remarks"
            />
            <FieldError message={errors.remarks?.message} />
          </div>

          <div className="flex items-center justify-between rounded-md border border-border bg-muted/40 p-3 text-sm">
            <span className="text-muted-foreground">Status preview</span>
            {previewStatus ? (
              <StockStatusBadge status={previewStatus} />
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </div>

          {formError && (
            <div
              role="alert"
              className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              <CircleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <div>
                <p className="font-medium">Unable to create stock</p>
                <p className="mt-1">{formError}</p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isBusy}
              className="h-10 px-4"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!canSubmit}
              className="h-10 px-4"
            >
              {isBusy ? "Creating..." : "Create stock"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
