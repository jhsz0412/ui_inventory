import { useMemo } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useForm, useWatch, type SubmitHandler } from "react-hook-form";

import { issueInventoryStock } from "@/features/inventory/api/inventory-api";
import { inventoryStockQueryKey } from "@/features/inventory/hooks/use-inventory-stock";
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

export default function IssueStockDialog({
  item,
  onClose,
  onSuccess,
}: IssueStockDialogProps) {
  const queryClient = useQueryClient();
  const issueSchema = useMemo(
    () => createIssueStockSchema(item.quantityOnHand),
    [item.quantityOnHand],
  );

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<IssueStockFormValues>({
    resolver: zodResolver(issueSchema),
    defaultValues: { quantity: undefined },
  });

  const enteredQuantity = useWatch({ control, name: "quantity" });
  const previewQuantity =
    Number.isFinite(enteredQuantity) && enteredQuantity > 0
      ? item.quantityOnHand - enteredQuantity
      : null;

  const issueMutation = useMutation({
    mutationFn: (values: IssueStockFormValues) =>
      issueInventoryStock(item.inventoryItemId, values.quantity),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: inventoryStockQueryKey,
      });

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
            Remove stock from this inventory item. The backend validates the
            available quantity before saving.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">
            {item.itemCode} — {item.itemName}
          </p>
          <p className="mt-1 text-muted-foreground">
            Available quantity:{" "}
            <span className="font-medium text-foreground">
              {formatInventoryQuantity(item.quantityOnHand)}
            </span>
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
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
              Cannot exceed the available quantity. Fractional values are
              supported.
            </p>
          </div>

          <div className="rounded-md border border-border bg-muted/40 p-3 text-sm">
            <p className="text-muted-foreground">
              Expected quantity after issuing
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
              The requested quantity exceeds the available stock.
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
            <Button type="submit" disabled={isBusy} className="h-10 px-4">
              {isBusy ? "Issuing..." : "Issue stock"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
