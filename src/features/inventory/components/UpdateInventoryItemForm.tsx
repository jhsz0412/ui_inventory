import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useForm, type SubmitHandler } from "react-hook-form";

import {
  updateInventoryItem,
  type UpdateInventoryItemRequest,
} from "@/features/inventory/api/inventory-api";
import { useInventoryCategories } from "@/features/inventory/hooks/use-inventory-categories";
import { inventoryItemsQueryKey } from "@/features/inventory/hooks/use-inventory-items";
import { inventoryStockQueryKey } from "@/features/inventory/hooks/use-inventory-stock";
import { useUnitsOfMeasure } from "@/features/inventory/hooks/use-units-of-measure";
import {
  updateInventoryItemSchema,
  type UpdateInventoryItemFormValues,
} from "@/features/inventory/schemas/inventory-item-schema";
import type { InventoryItem } from "@/features/inventory/types/inventory-item";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type UpdateInventoryItemFormProps = {
  item: InventoryItem;
  onSuccess: () => void;
  onCancel: () => void;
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

export default function UpdateInventoryItemForm({
  item,
  onSuccess,
  onCancel,
}: UpdateInventoryItemFormProps) {
  const queryClient = useQueryClient();
  const categoriesQuery = useInventoryCategories();
  const unitsQuery = useUnitsOfMeasure();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UpdateInventoryItemFormValues>({
    resolver: zodResolver(updateInventoryItemSchema),
    defaultValues: {
      itemCode: item.itemCode,
      name: item.name,
      categoryId: item.categoryId,
      unitOfMeasureId: item.unitOfMeasureId,
      description: item.description ?? "",
      reorderLevel: item.reorderLevel,
    },
  });

  const updateMutation = useMutation({
    mutationFn: (values: UpdateInventoryItemRequest) =>
      updateInventoryItem(item.id, values),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: inventoryItemsQueryKey }),
        queryClient.invalidateQueries({ queryKey: inventoryStockQueryKey }),
      ]);

      onSuccess();
    },
  });

  const onSubmit: SubmitHandler<UpdateInventoryItemFormValues> = (values) => {
    updateMutation.mutate({
      itemCode: values.itemCode.trim(),
      name: values.name.trim(),
      categoryId: values.categoryId,
      unitOfMeasureId: values.unitOfMeasureId,
      description: values.description.trim() || null,
      reorderLevel: values.reorderLevel,
    });
  };

  const categoryError = categoriesQuery.isError
    ? getInventoryErrorMessage(
        categoriesQuery.error,
        "Unable to load categories.",
      )
    : "";

  const unitError = unitsQuery.isError
    ? getInventoryErrorMessage(
        unitsQuery.error,
        "Unable to load units of measure.",
      )
    : "";

  const formError = updateMutation.isError
    ? getInventoryErrorMessage(
        updateMutation.error,
        "Unable to update the inventory item.",
      )
    : "";

  const optionsLoading =
    categoriesQuery.isPending || unitsQuery.isPending;

  const hasActiveCategory = (categoriesQuery.data ?? []).some(
    (category) => category.isActive,
  );
  const hasActiveUnit = (unitsQuery.data ?? []).some(
    (unit) => unit.isActive,
  );

  const isBusy = updateMutation.isPending || isSubmitting;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="update-item-code">
            Item code{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="update-item-code"
            {...register("itemCode")}
            autoComplete="off"
            maxLength={50}
            aria-required="true"
            aria-invalid={Boolean(errors.itemCode)}
            className="h-10"
            placeholder="Enter item code"
          />
          <FieldError message={errors.itemCode?.message} />
          <p className="text-xs text-muted-foreground">
            The backend allows changing the item code; the six-digit stock
            number stays fixed.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="update-item-stock-number">Stock number</Label>
          <Input
            id="update-item-stock-number"
            value={item.stockNumber}
            readOnly
            aria-readonly="true"
            className="h-10 bg-muted text-muted-foreground"
          />
          <p className="text-xs text-muted-foreground">
            Generated by the backend and cannot be changed.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="update-item-name">
            Item name{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="update-item-name"
            {...register("name")}
            autoComplete="off"
            maxLength={200}
            aria-required="true"
            aria-invalid={Boolean(errors.name)}
            className="h-10"
            placeholder="Enter item name"
          />
          <FieldError message={errors.name?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="update-item-category">
            Category{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <select
            id="update-item-category"
            {...register("categoryId")}
            className={selectClassName}
            disabled={optionsLoading || categoriesQuery.isError}
            aria-required="true"
            aria-invalid={Boolean(errors.categoryId)}
          >
            <option value="">Select a category</option>
            {(categoriesQuery.data ?? [])
              .filter(
                (category) =>
                  category.isActive || category.id === item.categoryId,
              )
              .map((category) => (
                <option key={category.id} value={category.id}>
                  {category.code} — {category.name}
                  {!category.isActive ? " (Inactive)" : ""}
                </option>
              ))}
          </select>
          {categoryError && (
            <p role="alert" className="text-sm text-destructive">
              {categoryError}
            </p>
          )}
          <FieldError message={errors.categoryId?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="update-item-unit">
            Unit of measure{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <select
            id="update-item-unit"
            {...register("unitOfMeasureId")}
            className={selectClassName}
            disabled={optionsLoading || unitsQuery.isError}
            aria-required="true"
            aria-invalid={Boolean(errors.unitOfMeasureId)}
          >
            <option value="">Select a unit</option>
            {(unitsQuery.data ?? [])
              .filter(
                (unit) => unit.isActive || unit.id === item.unitOfMeasureId,
              )
              .map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.code} — {unit.name}
                  {!unit.isActive ? " (Inactive)" : ""}
                </option>
              ))}
          </select>
          {unitError && (
            <p role="alert" className="text-sm text-destructive">
              {unitError}
            </p>
          )}
          <FieldError message={errors.unitOfMeasureId?.message} />
        </div>

        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="update-item-description">Description</Label>
          <textarea
            id="update-item-description"
            {...register("description")}
            rows={3}
            maxLength={1000}
            aria-invalid={Boolean(errors.description)}
            className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30"
            placeholder="Optional item description"
          />
          <FieldError message={errors.description?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="update-item-reorder-level">
            Reorder level{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="update-item-reorder-level"
            type="number"
            min="0"
            step="any"
            {...register("reorderLevel", { valueAsNumber: true })}
            aria-required="true"
            aria-invalid={Boolean(errors.reorderLevel)}
            className="h-10"
          />
          <FieldError message={errors.reorderLevel?.message} />
        </div>
      </div>

      {optionsLoading && (
        <p role="status" className="text-sm text-muted-foreground">
          Loading categories and units of measure...
        </p>
      )}

      {!optionsLoading &&
        !categoriesQuery.isError &&
        !unitsQuery.isError &&
        (!hasActiveCategory || !hasActiveUnit) && (
          <p className="text-sm text-muted-foreground">
            An active category and unit of measure are required before saving
            this item.
          </p>
        )}

      {formError && (
        <div
          role="alert"
          className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <CircleAlert
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{formError}</span>
        </div>
      )}

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isBusy}
          className="h-10 px-4"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={
            isBusy ||
            optionsLoading ||
            categoriesQuery.isError ||
            unitsQuery.isError ||
            !hasActiveCategory ||
            !hasActiveUnit
          }
          className="h-10 px-4"
        >
          {isBusy ? "Saving..." : "Save changes"}
        </Button>
      </DialogFooter>
    </form>
  );
}
