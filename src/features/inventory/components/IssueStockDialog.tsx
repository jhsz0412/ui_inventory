import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useForm, useWatch, type SubmitHandler } from "react-hook-form";

import { issueInventoryStock } from "@/features/inventory/api/inventory-api";
import {
  inventoryStockCardQueryKey,
  inventoryStockQueryKey,
} from "@/features/inventory/hooks/use-inventory-stock";
import { useStockLocationOptions } from "@/features/inventory/hooks/use-stock-location-options";
import {
  createIssueStockSchema,
  type IssueStockFormValues,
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
import { cn } from "@/lib/utils";

type IssueStockDialogProps = {
  item: InventoryStockBalanceSummary;
  onClose: () => void;
  onSuccess: () => void;
};

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20";

export default function IssueStockDialog({
  item,
  onClose,
  onSuccess,
}: IssueStockDialogProps) {
  const queryClient = useQueryClient();
  const locations = useStockLocationOptions({
    itemId: item.inventoryItemId,
    requireStock: true,
  });

  const [selectedLocationId, setSelectedLocationId] = useState("");

  const selectedLocation = locations.options.find(
    (location) => location.id === selectedLocationId,
  );
  const available = selectedLocation?.quantityOnHand ?? null;

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<IssueStockFormValues>({
    resolver: zodResolver(createIssueStockSchema(available)),
    defaultValues: {
      storageLocationId: "",
      quantity: undefined,
      referenceNumber: "",
      remarks: "",
    },
  });

  const selectedLocationField = register("storageLocationId", {
    onChange: (event) => {
      setSelectedLocationId(event.target.value);
    },
  });

  const enteredQuantity = useWatch({ control, name: "quantity" });

  const previewQuantity =
    available !== null &&
    Number.isFinite(enteredQuantity) &&
    enteredQuantity > 0
      ? available - enteredQuantity
      : null;

  const issueMutation = useMutation({
    mutationFn: (values: IssueStockFormValues) =>
      issueInventoryStock({
        inventoryItemId: item.inventoryItemId,
        storageLocationId: values.storageLocationId,
        quantity: values.quantity,
        referenceNumber: values.referenceNumber.trim() || null,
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

  const onSubmit: SubmitHandler<IssueStockFormValues> = (values) => {
    issueMutation.mutate(values);
  };

  const isBusy = issueMutation.isPending || isSubmitting;
  const isConflict =
    issueMutation.error instanceof ApiError &&
    issueMutation.error.status === 409;
  const formError = issueMutation.isError
    ? getInventoryErrorMessage(
        issueMutation.error,
        "Unable to issue stock for this item.",
      )
    : "";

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
      disablePointerDismissal={issueMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !issueMutation.isPending) onClose();
      }}
    >
      <DialogContent showCloseButton={!issueMutation.isPending}>
        <DialogHeader>
          <DialogTitle>Issue stock</DialogTitle>
          <DialogDescription>
            Remove stock from a storage location. The backend validates the
            available quantity at that location before saving.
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

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-2">
            <Label htmlFor="issue-storage-location">
              Storage location{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <select
              id="issue-storage-location"
              {...selectedLocationField}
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
                No storage location currently holds stock for this item.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="issue-quantity">
              Quantity to issue{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="issue-quantity"
              type="number"
              min="0"
              step="any"
              inputMode="decimal"
              {...register("quantity", { valueAsNumber: true })}
              aria-required="true"
              aria-invalid={Boolean(errors.quantity)}
              className="h-10"
              placeholder="e.g. 10"
            />
            {errors.quantity?.message && (
              <p role="alert" className="text-sm text-destructive">
                {errors.quantity.message}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Cannot exceed the quantity available at the selected location.
              Fractional values are supported.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="issue-reference">Reference number</Label>
            <Input
              id="issue-reference"
              {...register("referenceNumber")}
              maxLength={100}
              aria-invalid={Boolean(errors.referenceNumber)}
              className="h-10"
              placeholder="e.g. RS-2026-0001 (optional)"
            />
            {errors.referenceNumber?.message && (
              <p role="alert" className="text-sm text-destructive">
                {errors.referenceNumber.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="issue-remarks">Remarks</Label>
            <textarea
              id="issue-remarks"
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
              Expected quantity at the selected location after issuing
            </p>
            <p
              className={cn(
                "mt-1 text-lg font-semibold",
                previewQuantity !== null &&
                  previewQuantity < 0 &&
                  "text-destructive",
              )}
            >
              {previewQuantity === null
                ? "—"
                : formatInventoryQuantity(previewQuantity)}
            </p>
          </div>

          {previewQuantity !== null && previewQuantity < 0 && (
            <p className="text-sm text-destructive">
              The requested quantity exceeds the available stock at this
              location.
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
              <div>
                <p className="font-medium">
                  {isConflict ? "Insufficient stock" : "Request failed"}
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
              {isBusy ? "Issuing..." : "Issue stock"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
