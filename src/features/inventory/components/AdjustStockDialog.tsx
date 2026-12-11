import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useForm, useWatch, type SubmitHandler } from "react-hook-form";

import { adjustInventoryStock } from "@/features/inventory/api/inventory-api";
import { inventoryStockQueryKey } from "@/features/inventory/hooks/use-inventory-stock";
import {
  createAdjustStockSchema,
  type AdjustStockFormValues,
} from "@/features/inventory/schemas/stock-schema";
import type { InventoryStockBalanceSummary } from "@/features/inventory/types/inventory-stock";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import {
  formatInventoryQuantity,
  formatSignedQuantity,
} from "@/features/inventory/utils/quantity";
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

type AdjustStockDialogProps = {
  item: InventoryStockBalanceSummary;
  onClose: () => void;
  onSuccess: () => void;
};

export default function AdjustStockDialog({
  item,
  onClose,
  onSuccess,
}: AdjustStockDialogProps) {
  const queryClient = useQueryClient();
  const [pendingReview, setPendingReview] =
    useState<AdjustStockFormValues | null>(null);

  const adjustSchema = useMemo(
    () => createAdjustStockSchema(item.quantityOnHand),
    [item.quantityOnHand],
  );

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<AdjustStockFormValues>({
    resolver: zodResolver(adjustSchema),
    defaultValues: {
      newQuantity: item.quantityOnHand,
      remarks: "",
    },
  });

  const enteredQuantity = useWatch({ control, name: "newQuantity" });
  const difference =
    Number.isFinite(enteredQuantity) && enteredQuantity >= 0
      ? enteredQuantity - item.quantityOnHand
      : null;

  const adjustMutation = useMutation({
    mutationFn: (values: AdjustStockFormValues) =>
      adjustInventoryStock(item.inventoryItemId, {
        newQuantity: values.newQuantity,
        remarks: values.remarks,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: inventoryStockQueryKey,
      });

      onSuccess();
    },
  });

  const onSubmit: SubmitHandler<AdjustStockFormValues> = (values) => {
    setPendingReview(values);
  };

  const isConflict =
    adjustMutation.error instanceof ApiError &&
    adjustMutation.error.status === 409;
  const formError = adjustMutation.isError
    ? getInventoryErrorMessage(
        adjustMutation.error,
        "Unable to adjust the stock quantity.",
      )
    : "";

  return (
    <Dialog
      open
      disablePointerDismissal={adjustMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !adjustMutation.isPending) {
          if (pendingReview) {
            setPendingReview(null);
          } else {
            onClose();
          }
        }
      }}
    >
      <DialogContent showCloseButton={!adjustMutation.isPending}>
        <DialogHeader>
          <DialogTitle>Adjust stock</DialogTitle>
          <DialogDescription>
            Set the new total quantity on hand. This is a correction, not a
            stock movement, and requires remarks.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">
            {item.itemCode} — {item.itemName}
          </p>
          <p className="mt-1 text-muted-foreground">
            Current quantity:{" "}
            <span className="font-medium text-foreground">
              {formatInventoryQuantity(item.quantityOnHand)}
            </span>
          </p>
        </div>

        {pendingReview ? (
          <div className="space-y-4">
            <div className="rounded-md border border-border bg-muted/40 p-4 text-sm">
              <p className="font-medium">Confirm adjustment</p>
              <dl className="mt-3 space-y-2">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Current quantity</dt>
                  <dd>{formatInventoryQuantity(item.quantityOnHand)}</dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">New quantity</dt>
                  <dd className="font-medium">
                    {formatInventoryQuantity(pendingReview.newQuantity)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-muted-foreground">Difference</dt>
                  <dd
                    className={cn(
                      "font-medium",
                      pendingReview.newQuantity > item.quantityOnHand
                        ? "text-emerald-700 dark:text-emerald-400"
                        : "text-amber-700 dark:text-amber-400",
                    )}
                  >
                    {formatSignedQuantity(
                      pendingReview.newQuantity - item.quantityOnHand,
                    )}
                  </dd>
                </div>
              </dl>
              <div className="mt-3 border-t border-border pt-3">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Remarks
                </p>
                <p className="mt-1 whitespace-pre-wrap">
                  {pendingReview.remarks}
                </p>
              </div>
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
                    {isConflict ? "Adjustment blocked" : "Request failed"}
                  </p>
                  <p className="mt-1">{formError}</p>
                </div>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPendingReview(null)}
                disabled={adjustMutation.isPending}
                className="h-10 px-4"
              >
                Back
              </Button>
              <Button
                type="button"
                onClick={() => adjustMutation.mutate(pendingReview)}
                disabled={adjustMutation.isPending}
                className="h-10 px-4"
              >
                {adjustMutation.isPending
                  ? "Adjusting..."
                  : "Confirm adjustment"}
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            <div className="space-y-2">
              <Label htmlFor="adjust-new-quantity">
                New quantity{" "}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              </Label>
              <Input
                id="adjust-new-quantity"
                type="number"
                min="0"
                step="any"
                inputMode="decimal"
                {...register("newQuantity", { valueAsNumber: true })}
                aria-required="true"
                aria-invalid={Boolean(errors.newQuantity)}
                className="h-10"
              />
              {errors.newQuantity?.message && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.newQuantity.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="adjust-remarks">
                Remarks{" "}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              </Label>
              <textarea
                id="adjust-remarks"
                {...register("remarks")}
                rows={3}
                maxLength={500}
                aria-required="true"
                aria-invalid={Boolean(errors.remarks)}
                className="w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30"
                placeholder="e.g. Physical inventory count"
              />
              {errors.remarks?.message && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.remarks.message}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Explain why the quantity is being adjusted. Up to 500
                characters.
              </p>
            </div>

            <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
              <p className="text-muted-foreground">
                Difference from current quantity
              </p>
              <p
                className={cn(
                  "mt-1 text-lg font-semibold",
                  difference === null
                    ? undefined
                    : difference > 0
                      ? "text-emerald-700 dark:text-emerald-400"
                      : difference < 0
                        ? "text-amber-700 dark:text-amber-400"
                        : undefined,
                )}
              >
                {difference === null
                  ? "—"
                  : formatSignedQuantity(difference)}
              </p>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="h-10 px-4"
              >
                Cancel
              </Button>
              <Button type="submit" className="h-10 px-4">
                Review adjustment
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
