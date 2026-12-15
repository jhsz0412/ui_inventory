import { useEffect } from "react";
import { useForm, useWatch, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { updatePpmpItem } from "@/features/planning/api/ppmp-api";
import { ppmpsQueryKey } from "@/features/planning/hooks/use-ppmps";
import {
  parseEstimatedUnitCost,
  updatePpmpItemSchema,
  type UpdatePpmpItemFormValues,
} from "@/features/planning/schemas/ppmp-item-schema";
import {
  formatAmount,
  formatQuantity,
} from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import type { Ppmp, PpmpItem } from "@/features/planning/types/ppmp";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type EditPpmpItemFormProps = {
  ppmp: Ppmp;
  item: PpmpItem;
  onCancel: () => void;
  onSuccess: (ppmp: Ppmp) => void;
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <p role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}

export default function EditPpmpItemForm({
  ppmp,
  item,
  onCancel,
  onSuccess,
}: EditPpmpItemFormProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<UpdatePpmpItemFormValues>({
    resolver: zodResolver(updatePpmpItemSchema),
    defaultValues: {
      plannedQuantity: item.plannedQuantity,
      estimatedUnitCost: item.estimatedUnitCost,
    },
  });

  const plannedQuantity =
    Number(useWatch({ control, name: "plannedQuantity" })) || 0;
  const estimatedUnitCost =
    Number(useWatch({ control, name: "estimatedUnitCost" })) || 0;
  const lineTotal = plannedQuantity * estimatedUnitCost;
  const updatedPpmpTotal =
    ppmp.totalEstimatedBudget - item.estimatedTotalCost + lineTotal;

  const updateMutation = useMutation({
    mutationFn: (values: UpdatePpmpItemFormValues) =>
      updatePpmpItem(ppmp.id, item.id, {
        plannedQuantity: values.plannedQuantity,
        estimatedUnitCost: values.estimatedUnitCost,
      }),
    onSuccess: async (updatedPpmp) => {
      await queryClient.invalidateQueries({ queryKey: ppmpsQueryKey });
      onSuccess(updatedPpmp);
    },
  });

  const onSubmit: SubmitHandler<UpdatePpmpItemFormValues> = (values) => {
    updateMutation.mutate(values);
  };

  const { reset: resetUpdateMutation } = updateMutation;

  useEffect(() => {
    if (!updateMutation.isError) return;

    const timeoutId = window.setTimeout(() => {
      resetUpdateMutation();
    }, 6000);

    return () => window.clearTimeout(timeoutId);
  }, [updateMutation.isError, resetUpdateMutation]);

  const isBusy = updateMutation.isPending || isSubmitting;

  const formError = updateMutation.isError
    ? getApiErrorMessage(updateMutation.error, "Unable to update the PPMP item.")
    : "";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
        <p className="font-medium">{item.itemName ?? "Inventory item"}</p>
        <p className="mt-1 text-muted-foreground">
          {item.itemCode ?? "—"} · {item.unitOfMeasureCode ?? "—"}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="edit-ppmp-item-quantity">
            Planned quantity{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="edit-ppmp-item-quantity"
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
          <Label htmlFor="edit-ppmp-item-unit-cost">
            Estimated unit cost{" "}
            <span className="text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="edit-ppmp-item-unit-cost"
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
        <div className="mt-2 flex items-center justify-between gap-4 border-t border-border pt-2">
          <span className="text-muted-foreground">
            Updated PPMP budget total
          </span>
          <span className="font-semibold tabular-nums">
            {formatAmount(updatedPpmpTotal)}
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
        <Button type="submit" disabled={isBusy} className="h-10 px-4">
          {isBusy ? "Saving..." : "Save changes"}
        </Button>
      </DialogFooter>
    </form>
  );
}
