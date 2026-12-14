import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useForm, type SubmitHandler } from "react-hook-form";

import { transferInventoryStock } from "@/features/inventory/api/inventory-api";
import {
  inventoryStockCardQueryKey,
  inventoryStockQueryKey,
} from "@/features/inventory/hooks/use-inventory-stock";
import { useStockLocationOptions } from "@/features/inventory/hooks/use-stock-location-options";
import {
  createTransferStockSchema,
  type TransferStockFormValues,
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

type TransferStockDialogProps = {
  item: InventoryStockBalanceSummary;
  onClose: () => void;
  onSuccess: () => void;
};

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20";

export default function TransferStockDialog({
  item,
  onClose,
  onSuccess,
}: TransferStockDialogProps) {
  const queryClient = useQueryClient();

  const sourceLocations = useStockLocationOptions({
    itemId: item.inventoryItemId,
    requireStock: true,
  });

  const [sourceStorageLocationId, setSourceStorageLocationId] =
    useState("");

  const destinationLocations = useStockLocationOptions({
    excludeLocationId: sourceStorageLocationId || undefined,
  });

  const selectedSource = sourceLocations.options.find(
    (location) => location.id === sourceStorageLocationId,
  );
  const available = selectedSource?.quantityOnHand ?? null;

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<TransferStockFormValues>({
    resolver: zodResolver(createTransferStockSchema(available)),
    defaultValues: {
      sourceStorageLocationId: "",
      destinationStorageLocationId: "",
      quantity: undefined,
      referenceNumber: "",
      remarks: "",
    },
  });

  const sourceLocationField = register("sourceStorageLocationId", {
    onChange: (event) => {
      setSourceStorageLocationId(event.target.value);
      setValue("destinationStorageLocationId", "", {
        shouldValidate: false,
      });
    },
  });

  const transferMutation = useMutation({
    mutationFn: (values: TransferStockFormValues) =>
      transferInventoryStock({
        inventoryItemId: item.inventoryItemId,
        sourceStorageLocationId: values.sourceStorageLocationId,
        destinationStorageLocationId: values.destinationStorageLocationId,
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

  const onSubmit: SubmitHandler<TransferStockFormValues> = (values) => {
    transferMutation.mutate(values);
  };

  const isBusy = transferMutation.isPending || isSubmitting;
  const isConflict =
    transferMutation.error instanceof ApiError &&
    transferMutation.error.status === 409;
  const formError = transferMutation.isError
    ? getInventoryErrorMessage(
        transferMutation.error,
        "Unable to transfer stock between locations.",
      )
    : "";

  const locationsError = sourceLocations.isError
    ? getInventoryErrorMessage(
        sourceLocations.error,
        "Unable to load storage locations.",
      )
    : "";
  const noSourceLocations =
    !sourceLocations.isPending &&
    !sourceLocations.isError &&
    sourceLocations.options.length === 0;
  const canSubmit =
    !isBusy &&
    sourceLocations.options.length > 0 &&
    destinationLocations.options.length > 0;

  return (
    <Dialog
      open
      disablePointerDismissal={transferMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !transferMutation.isPending) onClose();
      }}
    >
      <DialogContent showCloseButton={!transferMutation.isPending}>
        <DialogHeader>
          <DialogTitle>Transfer stock</DialogTitle>
          <DialogDescription>
            Move stock between two storage locations. Total quantity on hand is
            unchanged.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">
            {item.itemCode} — {item.itemName}
          </p>
          <p className="mt-1 text-muted-foreground">
            Total quantity on hand:{" "}
            <span className="font-medium text-foreground">
              {formatInventoryQuantity(item.quantityOnHand)}
            </span>
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="transfer-source">
              From storage location{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <select
              id="transfer-source"
              {...sourceLocationField}
              className={selectClassName}
              disabled={
                sourceLocations.isPending ||
                sourceLocations.options.length === 0
              }
              aria-required="true"
              aria-invalid={Boolean(errors.sourceStorageLocationId)}
            >
              <option value="">
                {sourceLocations.isPending
                  ? "Loading storage locations..."
                  : "Select the source location"}
              </option>
              {sourceLocations.options.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.label}
                </option>
              ))}
            </select>
            {errors.sourceStorageLocationId?.message && (
              <p role="alert" className="text-sm text-destructive">
                {errors.sourceStorageLocationId.message}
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
                  onClick={sourceLocations.refetch}
                  className="h-8 self-start px-3"
                >
                  Retry
                </Button>
              </div>
            )}
            {noSourceLocations && (
              <p className="text-sm text-muted-foreground">
                No storage location currently holds stock for this item.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="transfer-destination">
              To storage location{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <select
              id="transfer-destination"
              {...register("destinationStorageLocationId")}
              className={selectClassName}
              disabled={
                destinationLocations.isPending ||
                destinationLocations.options.length === 0
              }
              aria-required="true"
              aria-invalid={Boolean(errors.destinationStorageLocationId)}
            >
              <option value="">
                {destinationLocations.isPending
                  ? "Loading storage locations..."
                  : "Select the destination location"}
              </option>
              {destinationLocations.options.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.label}
                </option>
              ))}
            </select>
            {errors.destinationStorageLocationId?.message && (
              <p role="alert" className="text-sm text-destructive">
                {errors.destinationStorageLocationId.message}
              </p>
            )}
            {!destinationLocations.isPending &&
              !destinationLocations.isError &&
              destinationLocations.options.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No other active storage location is available.
                </p>
              )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="transfer-quantity">
              Quantity to transfer{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="transfer-quantity"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              {...register("quantity", { valueAsNumber: true })}
              aria-required="true"
              aria-invalid={Boolean(errors.quantity)}
              className="h-10"
              placeholder="e.g. 5"
            />
            {errors.quantity?.message && (
              <p role="alert" className="text-sm text-destructive">
                {errors.quantity.message}
              </p>
            )}
            {available !== null && (
              <p className="text-xs text-muted-foreground">
                Available at the source location:{" "}
                {formatInventoryQuantity(available)}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="transfer-reference">
              Reference number{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="transfer-reference"
              {...register("referenceNumber")}
              maxLength={100}
              aria-required="true"
              aria-invalid={Boolean(errors.referenceNumber)}
              className="h-10"
              placeholder="e.g. TR-2026-0001"
            />
            {errors.referenceNumber?.message && (
              <p role="alert" className="text-sm text-destructive">
                {errors.referenceNumber.message}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              The backend rejects a transfer whose reference was already used.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="transfer-remarks">Remarks</Label>
            <textarea
              id="transfer-remarks"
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
                  {isConflict ? "Transfer blocked" : "Request failed"}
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
              {isBusy ? "Transferring..." : "Transfer stock"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
