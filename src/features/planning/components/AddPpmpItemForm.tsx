import { useEffect, useMemo } from "react";
import { useForm, useWatch, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  addPpmpItem,
  type AddPpmpItemRequest,
} from "@/features/planning/api/ppmp-api";
import { ppmpsQueryKey } from "@/features/planning/hooks/use-ppmps";
import {
  addPpmpItemSchema,
  parseEstimatedUnitCost,
  type AddPpmpItemFormValues,
} from "@/features/planning/schemas/ppmp-item-schema";
import { formatAmount, formatQuantity } from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import type { Ppmp } from "@/features/planning/types/ppmp";
import { useInventoryItems } from "@/features/inventory/hooks/use-inventory-items";
import { useUnitsOfMeasure } from "@/features/inventory/hooks/use-units-of-measure";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type AddPpmpItemFormProps = {
  ppmp: Ppmp;
  onCancel: () => void;
  onSuccess: (ppmp: Ppmp) => void;
};

const errorClassName = "text-sm text-destructive";

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <p role="alert" className={errorClassName}>
      {message}
    </p>
  );
}

export default function AddPpmpItemForm({
  ppmp,
  onCancel,
  onSuccess,
}: AddPpmpItemFormProps) {
  const queryClient = useQueryClient();
  const inventoryItemsQuery = useInventoryItems();
  const unitsQuery = useUnitsOfMeasure();

  const existingInventoryItemIds = useMemo(
    () => new Set(ppmp.items.map((item) => item.inventoryItemId)),
    [ppmp.items],
  );

  const eligibleItems = useMemo(
    () =>
      (inventoryItemsQuery.data ?? []).filter(
        (item) => item.isActive && !existingInventoryItemIds.has(item.id),
      ),
    [inventoryItemsQuery.data, existingInventoryItemIds],
  );

  const unitNameById = useMemo(
    () =>
      new Map(
        (unitsQuery.data ?? []).map((unit) => [unit.id, `${unit.code}`]),
      ),
    [unitsQuery.data],
  );

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<AddPpmpItemFormValues>({
    resolver: zodResolver(addPpmpItemSchema),
    defaultValues: {
      inventoryItemId: "",
      plannedQuantity: 1,
      estimatedUnitCost: 0,
    },
  });

  const selectedInventoryItemId = useWatch({
    control,
    name: "inventoryItemId",
  });
  const plannedQuantity =
    Number(useWatch({ control, name: "plannedQuantity" })) || 0;
  const estimatedUnitCost =
    Number(useWatch({ control, name: "estimatedUnitCost" })) || 0;
  const lineTotal = plannedQuantity * estimatedUnitCost;

  const selectedItem = eligibleItems.find(
    (item) => item.id === selectedInventoryItemId,
  );

  const addMutation = useMutation({
    mutationFn: (values: AddPpmpItemFormValues) => {
      const request: AddPpmpItemRequest = {
        inventoryItemId: values.inventoryItemId,
        plannedQuantity: values.plannedQuantity,
        estimatedUnitCost: values.estimatedUnitCost,
      };

      return addPpmpItem(ppmp.id, request);
    },
    onSuccess: async (updatedPpmp) => {
      await queryClient.invalidateQueries({ queryKey: ppmpsQueryKey });
      onSuccess(updatedPpmp);
    },
  });

  const onSubmit: SubmitHandler<AddPpmpItemFormValues> = (values) => {
    addMutation.mutate(values);
  };

  const { reset: resetAddMutation } = addMutation;

  useEffect(() => {
    if (!addMutation.isError) return;

    const timeoutId = window.setTimeout(() => {
      resetAddMutation();
    }, 6000);

    return () => window.clearTimeout(timeoutId);
  }, [addMutation.isError, resetAddMutation]);

  const isBusy = addMutation.isPending || isSubmitting;
  const optionsLoading = inventoryItemsQuery.isPending || unitsQuery.isPending;

  const formError = addMutation.isError
    ? getApiErrorMessage(addMutation.error, "Unable to add the PPMP item.")
    : "";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <div className="space-y-2">
        <Label htmlFor="ppmp-item-inventory">
          Inventory item{" "}
          <span className="text-destructive" aria-hidden="true">
            *
          </span>
        </Label>
        <select
          id="ppmp-item-inventory"
          {...register("inventoryItemId")}
          aria-required="true"
          aria-invalid={Boolean(errors.inventoryItemId)}
          className={selectClassName}
          disabled={optionsLoading || inventoryItemsQuery.isError}
          defaultValue=""
        >
          <option value="">Select an active inventory item</option>
          {eligibleItems.map((item) => (
            <option key={item.id} value={item.id}>
              {item.itemCode} — {item.name}
            </option>
          ))}
        </select>
        <FieldError message={errors.inventoryItemId?.message} />
        {!optionsLoading && eligibleItems.length === 0 && (
          <p className={errorClassName}>
            No eligible active inventory items are available. Items already in
            this PPMP cannot be added again.
          </p>
        )}
      </div>

      {selectedItem && (
        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">{selectedItem.name}</p>
          <dl className="mt-2 grid gap-2 sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted-foreground">Item code</dt>
              <dd className="font-medium">{selectedItem.itemCode}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Unit of measure</dt>
              <dd className="font-medium">
                {unitNameById.get(selectedItem.unitOfMeasureId) ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Status</dt>
              <dd className="font-medium text-emerald-700 dark:text-emerald-400">
                Active
              </dd>
            </div>
          </dl>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="ppmp-item-quantity">
            Planned quantity{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="ppmp-item-quantity"
            type="number"
            min="0"
            step="any"
            {...register("plannedQuantity", { valueAsNumber: true })}
            aria-required="true"
            aria-invalid={Boolean(errors.plannedQuantity)}
            className="h-10"
          />
          <FieldError message={errors.plannedQuantity?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ppmp-item-unit-cost">
            Estimated unit cost{" "}
            <span className="text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="ppmp-item-unit-cost"
            type="number"
            min="0"
            step="0.01"
            {...register("estimatedUnitCost", {
              setValueAs: parseEstimatedUnitCost,
            })}
            aria-invalid={Boolean(errors.estimatedUnitCost)}
            className="h-10"
          />
          <FieldError message={errors.estimatedUnitCost?.message} />
          <p className="text-xs text-muted-foreground">
            Leave blank or enter 0 when cost is not tracked.
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-border p-4 text-sm">
        <div className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground">Estimated total cost</span>
          <span className="font-semibold tabular-nums">
            {formatAmount(lineTotal)}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between gap-4">
          <span className="text-muted-foreground">
            Current PPMP budget total
          </span>
          <span className="font-medium tabular-nums">
            {formatAmount(ppmp.totalEstimatedBudget)}
          </span>
        </div>
        <div className="mt-2 flex items-center justify-between gap-4 border-t border-border pt-2">
          <span className="text-muted-foreground">
            Updated PPMP budget total
          </span>
          <span className="font-semibold tabular-nums">
            {formatAmount(ppmp.totalEstimatedBudget + lineTotal)}
          </span>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Planned quantity {formatQuantity(plannedQuantity)} × unit cost{" "}
          {formatAmount(estimatedUnitCost)}
        </p>
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {formError}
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
          disabled={isBusy || optionsLoading || eligibleItems.length === 0}
          className="h-10 px-4"
        >
          {isBusy ? "Adding..." : "Add item"}
        </Button>
      </DialogFooter>
    </form>
  );
}
