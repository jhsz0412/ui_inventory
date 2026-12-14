import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { updateRequisitionItem } from "@/features/requisitions/api/requisition-api";
import { requisitionsQueryKey } from "@/features/requisitions/hooks/use-requisitions";
import type {
  Requisition,
  RequisitionItem,
} from "@/features/requisitions/types/requisition";
import { getRequisitionErrorMessage } from "@/features/requisitions/utils/errors";
import {
  ppmpsQueryKey,
  usePpmps,
  usePpmpUtilization,
} from "@/features/planning/hooks/use-ppmps";
import {
  formatAmount,
  formatQuantity,
} from "@/features/planning/shared/utils/format";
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

type EditRequisitionItemDialogProps = {
  requisition: Requisition;
  item: RequisitionItem;
  onClose: () => void;
  onSuccess: (message: string) => void;
};

/**
 * Edits the requested quantity and notes of a draft requisition item.
 *
 * The backend re-validates the PPMP allocation on every change. The dialog
 * shows the same allocation numbers so a user sees the limit before the
 * backend rejects the request, but it never weakens that validation: the
 * backend's message is displayed when it refuses.
 */
export default function EditRequisitionItemDialog({
  requisition,
  item,
  onClose,
  onSuccess,
}: EditRequisitionItemDialogProps) {
  const queryClient = useQueryClient();
  const [quantity, setQuantity] = useState(String(item.quantityRequested));
  const [notes, setNotes] = useState(item.notes ?? "");
  const [validationError, setValidationError] = useState("");

  const approvedPpmpsQuery = usePpmps({
    fiscalYearId: requisition.fiscalYearId,
    departmentId: requisition.departmentId,
    status: "Approved",
  });
  const approvedPpmp = approvedPpmpsQuery.data?.[0];
  const utilizationQuery = usePpmpUtilization(
    approvedPpmp?.id ?? null,
    Boolean(approvedPpmp),
  );

  const allocation = (utilizationQuery.data?.items ?? []).find(
    (entry) => entry.ppmpItemId === item.ppmpItemId,
  );

  const currentBudget = item.quantityRequested * item.estimatedUnitCost;
  // The utilization figures already include this item's own reservation, so
  // the maximum is the remaining allocation plus what this line reserves.
  const maxQuantity = allocation
    ? allocation.remainingQuantity + item.quantityRequested
    : null;
  const maxBudget = allocation
    ? allocation.remainingBudget + currentBudget
    : null;

  const requestedQuantity = Number(quantity);
  const requestedBudget = Number.isFinite(requestedQuantity)
    ? requestedQuantity * item.estimatedUnitCost
    : 0;

  const updateMutation = useMutation({
    mutationFn: () =>
      updateRequisitionItem(requisition.id, item.id, {
        quantityRequested: requestedQuantity,
        notes: notes.trim() || null,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: requisitionsQueryKey }),
        queryClient.invalidateQueries({ queryKey: ppmpsQueryKey }),
      ]);

      onSuccess("Requisition item updated.");
    },
  });

  function handleSubmit() {
    setValidationError("");

    if (!Number.isFinite(requestedQuantity) || requestedQuantity <= 0) {
      setValidationError("Requested quantity must be greater than zero.");
      return;
    }

    if (maxQuantity !== null && requestedQuantity > maxQuantity) {
      setValidationError(
        `Requested quantity exceeds the available PPMP quantity of ${formatQuantity(
          maxQuantity,
        )}.`,
      );
      return;
    }

    if (maxBudget !== null && requestedBudget > maxBudget) {
      setValidationError(
        `Requested budget exceeds the available PPMP budget of ${formatAmount(
          maxBudget,
        )}.`,
      );
      return;
    }

    updateMutation.mutate();
  }

  const isBusy = updateMutation.isPending;
  const mutationError = updateMutation.isError
    ? getRequisitionErrorMessage(
        updateMutation.error,
        "Unable to update the requisition item.",
      )
    : "";

  return (
    <Dialog
      open
      disablePointerDismissal={isBusy}
      onOpenChange={(open) => {
        if (!open && !isBusy) onClose();
      }}
    >
      <DialogContent showCloseButton={!isBusy}>
        <DialogHeader>
          <DialogTitle>Edit requisition item</DialogTitle>
          <DialogDescription>
            The PPMP item stays the same. The backend re-checks quantity and
            budget allocation before saving.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">
            {item.itemName ?? "Item"}{" "}
            {item.stockNumber ? `· ${item.stockNumber}` : ""}
          </p>
          <p className="mt-1 text-muted-foreground">
            UOM {item.unitOfMeasureCode ?? "—"} · Estimated unit cost{" "}
            {formatAmount(item.estimatedUnitCost)}
          </p>
        </div>

        {allocation && (
          <div className="grid grid-cols-2 gap-3 rounded-lg border border-border p-4 text-sm sm:grid-cols-4">
            <div>
              <p className="text-xs text-muted-foreground">PPMP approved</p>
              <p className="font-medium tabular-nums">
                {formatQuantity(allocation.approvedQuantity)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Reserved</p>
              <p className="font-medium tabular-nums">
                {formatQuantity(allocation.reservedQuantity)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Remaining quantity</p>
              <p className="font-medium tabular-nums">
                {formatQuantity(allocation.remainingQuantity)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Remaining budget</p>
              <p className="font-medium tabular-nums">
                {formatAmount(allocation.remainingBudget)}
              </p>
            </div>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="edit-item-quantity">
              Quantity requested{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id="edit-item-quantity"
              type="number"
              min="0"
              step="any"
              value={quantity}
              onChange={(event) => {
                setQuantity(event.target.value);
                setValidationError("");
              }}
              className="h-10"
              disabled={isBusy}
            />
            {maxQuantity !== null && (
              <p className="text-xs text-muted-foreground">
                Up to {formatQuantity(maxQuantity)} is available for this line.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-item-notes">Notes</Label>
            <Input
              id="edit-item-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              maxLength={500}
              className="h-10"
              placeholder="Optional item note"
              disabled={isBusy}
            />
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          Estimated requested budget:{" "}
          <span className="font-medium text-foreground">
            {formatAmount(requestedBudget)}
          </span>
          {maxBudget !== null && <> of {formatAmount(maxBudget)} available</>}
        </p>

        {(validationError || mutationError) && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{validationError || mutationError}</span>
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
            type="button"
            onClick={handleSubmit}
            disabled={isBusy}
            className="h-10 px-4"
          >
            {isBusy ? "Saving..." : "Save item"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
