import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useForm, useWatch, type SubmitHandler } from "react-hook-form";

import { receiveInventoryStock } from "@/features/inventory/api/inventory-api";
import {
  inventoryStockCardQueryKey,
  inventoryStockQueryKey,
} from "@/features/inventory/hooks/use-inventory-stock";
import { useStockLocationOptions } from "@/features/inventory/hooks/use-stock-location-options";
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

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20";

export default function ReceiveStockDialog({
  item,
  onClose,
  onSuccess,
}: ReceiveStockDialogProps) {
  const queryClient = useQueryClient();
  const locations = useStockLocationOptions();

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<ReceiveStockFormValues>({
    resolver: zodResolver(receiveStockSchema),
    defaultValues: {
      storageLocationId: "",
      quantity: undefined,
      referenceNumber: "",
      remarks: "",
    },
  });

  const enteredQuantity = useWatch({ control, name: "quantity" });
  const selectedLocationId = useWatch({
    control,
    name: "storageLocationId",
  });
  const previewQuantity =
    Number.isFinite(enteredQuantity) && enteredQuantity > 0
      ? item.quantityOnHand + enteredQuantity
      : null;

  const receiveMutation = useMutation({
    mutationFn: (values: ReceiveStockFormValues) =>
      receiveInventoryStock({
        inventoryItemId: item.inventoryItemId,
        storageLocationId: values.storageLocationId,
        quantity: values.quantity,
        referenceNumber: values.referenceNumber.trim(),
        remarks: values.remarks.trim() || null,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: inventoryStockQueryKey }),
        queryClient.invalidateQueries({
          queryKey: inventoryStockCardQueryKey,
        }),
      ]);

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

  const locationsError = locations.isError
    ? getInventoryErrorMessage(
        locations.error,
        "Unable to load storage locations.",
      )
    : "";
  const noLocations =
    !locations.isPending && !locations.isError && locations.options.length === 0;
  const canSubmit = !isBusy && locations.options.length > 0;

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
            Add stock to a storage location. The backend records the movement
            and updates both the location and total balances.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">
            {item.itemCode} — {item.itemName}
          </p>
          <p className="mt-1 text-muted-foreground">
            Current total quantity on hand:{" "}
            <span className="font-medium text-foreground">
              {formatInventoryQuantity(item.quantityOnHand)}
            </span>
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="receive-storage-location">
              Storage location{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <select
              id="receive-storage-location"
              {...register("storageLocationId")}
              className={selectClassName}
              disabled={locations.isPending || locations.options.length === 0}
              aria-required="true"
              aria-invalid={Boolean(errors.storageLocationId)}
            >
              <option value="">
                {locations.isPending
                  ? "Loading storage locations..."
                  : "Select a storage location"}
              </option>
              {locations.options.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.label}
                </option>
              ))}
            </select>
            {errors.storageLocationId?.message && (
              <p role="alert" className="text-sm text-destructive">
                {errors.storageLocationId.message}
              </p>
            )}
            {locationsError && (
              <div className="flex flex-col gap-2">
                <p role="alert" className="text-sm text-destructive">
                  {locationsError}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={locations.refetch}
                  className="h-8 self-start px-3"
                >
                  Retry
                </Button>
              </div>
            )}
            {noLocations && (
              <p className="text-sm text-muted-foreground">
                No active storage locations are available. Create or activate a
                storage location before receiving stock.
              </p>
            )}
            {selectedLocationId && (
              <p className="text-xs text-muted-foreground">
                Stock is added to the selected location only.
              </p>
            )}
          </div>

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

          <div className="space-y-2">
            <Label htmlFor="receive-reference">
              Reference number{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="receive-reference"
              {...register("referenceNumber")}
              maxLength={100}
              aria-required="true"
              aria-invalid={Boolean(errors.referenceNumber)}
              className="h-10"
              placeholder="e.g. RR-2026-0001"
            />
            {errors.referenceNumber?.message && (
              <p role="alert" className="text-sm text-destructive">
                {errors.referenceNumber.message}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              The backend rejects duplicate receipts for the same reference and
              location.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="receive-remarks">Remarks</Label>
            <textarea
              id="receive-remarks"
              {...register("remarks")}
              rows={2}
              maxLength={500}
              aria-invalid={Boolean(errors.remarks)}
              className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30"
              placeholder="Optional remarks"
            />
            {errors.remarks?.message && (
              <p role="alert" className="text-sm text-destructive">
                {errors.remarks.message}
              </p>
            )}
          </div>

          <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
            <p className="text-muted-foreground">
              Expected total quantity after receiving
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
                  {isConflict ? "Unable to receive stock" : "Request failed"}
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
            <Button
              type="submit"
              disabled={!canSubmit}
              className="h-10 px-4"
            >
              {isBusy ? "Receiving..." : "Receive stock"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
