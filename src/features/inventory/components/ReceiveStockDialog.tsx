import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useForm, useWatch, type SubmitHandler } from "react-hook-form";

import { receiveInventoryStock } from "@/features/inventory/api/inventory-api";
import { inventoryStockQueryKey } from "@/features/inventory/hooks/use-inventory-stock";
import {
  receiveStockSchema,
  type ReceiveStockFormValues,
} from "@/features/inventory/schemas/stock-schema";
import type { InventoryStockBalanceSummary } from "@/features/inventory/types/inventory-stock";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import { formatInventoryQuantity } from "@/features/inventory/utils/quantity";
import { ApiError } from "@/services/api-error";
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

type ReceiveStockDialogProps = {
  item: InventoryStockBalanceSummary;
  onClose: () => void;
  onSuccess: () => void;
};

export default function ReceiveStockDialog({
  item,
  onClose,
  onSuccess,
}: ReceiveStockDialogProps) {
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ReceiveStockFormValues>({
    resolver: zodResolver(receiveStockSchema),
    defaultValues: { quantity: undefined },
  });

  const enteredQuantity = useWatch({ control, name: "quantity" });
  const previewQuantity =
    Number.isFinite(enteredQuantity) && enteredQuantity > 0
      ? item.quantityOnHand + enteredQuantity
      : null;

  const receiveMutation = useMutation({
    mutationFn: (values: ReceiveStockFormValues) =>
      receiveInventoryStock(item.inventoryItemId, values.quantity),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: inventoryStockQueryKey,
      });

      onSuccess();
    },
  });

  const onSubmit: SubmitHandler<ReceiveStockFormValues> = (values) => {
    receiveMutation.mutate(values);
  };

  const isBusy = receiveMutation.isPending || isSubmitting;
  const formError = receiveMutation.isError
    ? getInventoryErrorMessage(
        receiveMutation.error,
        "Unable to receive stock for this item.",
      )
    : "";

  const isConflict =
    receiveMutation.error instanceof ApiError &&
    receiveMutation.error.status === 409;

  return (
    <Dialog
      open
      disablePointerDismissal={receiveMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !receiveMutation.isPending) onClose();
      }}
    >
      <DialogContent showCloseButton={!receiveMutation.isPending}>
        <DialogHeader>
          <DialogTitle>Receive stock</DialogTitle>
          <DialogDescription>
            Add stock to this inventory item. The backend records the movement
            and updates the balance.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">
            {item.itemCode} — {item.itemName}
          </p>
          <p className="mt-1 text-muted-foreground">
            Current quantity on hand:{" "}
            <span className="font-medium text-foreground">
              {formatInventoryQuantity(item.quantityOnHand)}
            </span>
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="receive-quantity">
              Quantity to receive{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="receive-quantity"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              {...register("quantity", { valueAsNumber: true })}
              aria-required="true"
              aria-invalid={Boolean(errors.quantity)}
              className="h-10"
              placeholder="e.g. 50"
            />
            {errors.quantity?.message && (
              <p role="alert" className="text-sm text-destructive">
                {errors.quantity.message}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Fractional quantities are supported.
            </p>
          </div>

          <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
            <p className="text-muted-foreground">
              Expected quantity after receiving
            </p>
            <p className="mt-1 text-lg font-semibold">
              {previewQuantity === null
                ? "—"
                : formatInventoryQuantity(previewQuantity)}
            </p>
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
                <p className="font-medium">
                  {isConflict
                    ? "Unable to receive stock"
                    : "Request failed"}
                </p>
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
            <Button type="submit" disabled={isBusy} className="h-10 px-4">
              {isBusy ? "Receiving..." : "Receive stock"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
