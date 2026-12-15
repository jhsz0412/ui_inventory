import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, LoaderCircle } from "lucide-react";

import { addRequisitionItem } from "@/features/requisitions/api/requisition-api";
import { requisitionsQueryKey } from "@/features/requisitions/hooks/use-requisitions";
import type { Requisition } from "@/features/requisitions/types/requisition";
import {
  ppmpsQueryKey,
  usePpmps,
  usePpmpUtilization,
} from "@/features/planning/hooks/use-ppmps";
import {
  formatAmount,
  formatQuantity,
  getUsagePercent,
} from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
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

type AddRequisitionItemDialogProps = {
  requisition: Requisition;
  onClose: () => void;
  onSuccess: () => void;
};

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

function AllocationStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-medium tabular-nums">{value}</p>
    </div>
  );
}

export default function AddRequisitionItemDialog({
  requisition,
  onClose,
  onSuccess,
}: AddRequisitionItemDialogProps) {
  const queryClient = useQueryClient();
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

  const [selectedPpmpItemId, setSelectedPpmpItemId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [notes, setNotes] = useState("");
  const [validationError, setValidationError] = useState("");

  const eligibleItems = useMemo(
    () =>
      (utilizationQuery.data?.items ?? []).filter(
        // Cost is optional: a PPMP item with a zero budget still has
        // remaining quantity and must stay selectable. The budget
        // comparison in handleSubmit still guards non-zero costs.
        (item) => item.remainingQuantity > 0,
      ),
    [utilizationQuery.data],
  );

  const selectedItem = eligibleItems.find(
    (item) => item.ppmpItemId === selectedPpmpItemId,
  );

  const requestedQuantity = Number(quantity);
  const requestedBudget =
    selectedItem && Number.isFinite(requestedQuantity)
      ? requestedQuantity * selectedItem.estimatedUnitCost
      : 0;

  const addMutation = useMutation({
    mutationFn: () => {
      if (!selectedItem) {
        throw new Error("Select an approved PPMP item.");
      }

      return addRequisitionItem(requisition.id, {
        ppmpItemId: selectedItem.ppmpItemId,
        inventoryItemId: selectedItem.inventoryItemId,
        quantityRequested: requestedQuantity,
        notes: notes.trim() || null,
      });
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: requisitionsQueryKey }),
        // Adding a requisition item reserves PPMP quantity and budget, so
        // cached utilization and PPMP details are no longer accurate.
        queryClient.invalidateQueries({ queryKey: ppmpsQueryKey }),
      ]);
      onSuccess();
    },
  });

  function handleSubmit() {
    setValidationError("");

    if (!selectedItem) {
      setValidationError("Select a PPMP item to add to the requisition.");
      return;
    }

    if (!Number.isFinite(requestedQuantity) || requestedQuantity <= 0) {
      setValidationError("Requested quantity must be greater than zero.");
      return;
    }

    if (requestedQuantity > selectedItem.remainingQuantity) {
      setValidationError(
        `Requested quantity exceeds the remaining PPMP quantity of ${formatQuantity(
          selectedItem.remainingQuantity,
        )}.`,
      );
      return;
    }

    if (requestedBudget > selectedItem.remainingBudget) {
      setValidationError(
        `Requested budget exceeds the remaining PPMP budget of ${formatAmount(
          selectedItem.remainingBudget,
        )}.`,
      );
      return;
    }

    addMutation.mutate();
  }

  const isBusy = addMutation.isPending;

  return (
    <Dialog
      open
      disablePointerDismissal={isBusy}
      onOpenChange={(open) => {
        if (!open && !isBusy) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-3xl" showCloseButton={!isBusy}>
        <DialogHeader>
          <DialogTitle>Add requisition item</DialogTitle>
          <DialogDescription>
            Items must come from the department's approved PPMP for this fiscal
            year. The backend enforces quantity and budget allocation.
          </DialogDescription>
        </DialogHeader>

        {approvedPpmpsQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Looking up the approved PPMP...
          </div>
        ) : approvedPpmpsQuery.isError ? (
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {getApiErrorMessage(
              approvedPpmpsQuery.error,
              "Unable to load the department's approved PPMP.",
            )}
          </div>
        ) : !approvedPpmp ? (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300">
            <p className="font-medium">No approved PPMP is available</p>
            <p className="mt-1">
              This department does not have an approved PPMP for the
              requisition's fiscal year. Requisition items cannot be added
              without an approved PPMP.
            </p>
          </div>
        ) : utilizationQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading PPMP item allocations...
          </div>
        ) : utilizationQuery.isError ? (
          <div
            role="alert"
            className="space-y-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <p>
              {getApiErrorMessage(
                utilizationQuery.error,
                "Unable to load PPMP item allocations.",
              )}
            </p>
            {utilizationQuery.error instanceof ApiError &&
              utilizationQuery.error.status === 403 && (
                <p>
                  Viewing PPMP allocations requires the
                  planning.ppmp.utilization.read permission.
                </p>
              )}
          </div>
        ) : eligibleItems.length === 0 ? (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300">
            <p className="font-medium">No PPMP items have remaining allocation</p>
            <p className="mt-1">
              Every approved PPMP item for {approvedPpmp.code} is fully
              committed by existing requisitions.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <p className="rounded-md border border-border bg-muted/40 p-3 text-sm">
              Approved PPMP:{" "}
              <span className="font-medium">{approvedPpmp.code}</span>
            </p>

            <div className="space-y-2">
              <Label htmlFor="requisition-ppmp-item">
                PPMP item{" "}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              </Label>
              <select
                id="requisition-ppmp-item"
                value={selectedPpmpItemId}
                onChange={(event) => {
                  setSelectedPpmpItemId(event.target.value);
                  setValidationError("");
                }}
                className={selectClassName}
                disabled={isBusy}
              >
                <option value="">Select an eligible PPMP item</option>
                {eligibleItems.map((item) => (
                  <option key={item.ppmpItemId} value={item.ppmpItemId}>
                    {item.itemCode ?? "—"} — {item.itemName ?? "Item"} (remaining{" "}
                    {formatQuantity(item.remainingQuantity)})
                  </option>
                ))}
              </select>
            </div>

            {selectedItem && (
              <div className="rounded-lg border border-border bg-muted/30 p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium">{selectedItem.itemName}</p>
                  <span className="text-muted-foreground">
                    {selectedItem.itemCode} ·{" "}
                    {selectedItem.unitOfMeasureCode ?? "—"}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <AllocationStat
                    label="Approved quantity"
                    value={formatQuantity(selectedItem.approvedQuantity)}
                  />
                  <AllocationStat
                    label="Reserved"
                    value={formatQuantity(selectedItem.reservedQuantity)}
                  />
                  <AllocationStat
                    label="Fulfilled"
                    value={formatQuantity(selectedItem.fulfilledQuantity)}
                  />
                  <AllocationStat
                    label="Remaining quantity"
                    value={formatQuantity(selectedItem.remainingQuantity)}
                  />
                  <AllocationStat
                    label="Estimated unit cost"
                    value={formatAmount(selectedItem.estimatedUnitCost)}
                  />
                  <AllocationStat
                    label="Approved budget"
                    value={formatAmount(selectedItem.approvedBudget)}
                  />
                  <AllocationStat
                    label="Remaining budget"
                    value={formatAmount(selectedItem.remainingBudget)}
                  />
                  <AllocationStat
                    label="Committed"
                    value={`${getUsagePercent(
                      selectedItem.reservedBudget +
                        selectedItem.fulfilledBudget,
                      selectedItem.approvedBudget,
                    ).toFixed(0)}%`}
                  />
                </div>
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="requisition-item-quantity">
                  Quantity requested{" "}
                  <span className="text-destructive" aria-hidden="true">
                    *
                  </span>
                </Label>
                <Input
                  id="requisition-item-quantity"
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
              </div>

              <div className="space-y-2">
                <Label htmlFor="requisition-item-notes">Notes</Label>
                <Input
                  id="requisition-item-notes"
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  maxLength={500}
                  className="h-10"
                  placeholder="Optional item note"
                  disabled={isBusy}
                />
              </div>
            </div>

            {selectedItem && (
              <p className="text-sm text-muted-foreground">
                Estimated requested budget:{" "}
                <span className="font-medium text-foreground">
                  {formatAmount(requestedBudget)}
                </span>{" "}
                of {formatAmount(selectedItem.remainingBudget)} remaining
              </p>
            )}
          </div>
        )}

        {validationError && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{validationError}</span>
          </div>
        )}

        {addMutation.isError && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>
              {getApiErrorMessage(
                addMutation.error,
                "Unable to add the requisition item.",
              )}
            </span>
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
            disabled={isBusy || !approvedPpmp || eligibleItems.length === 0}
            className="h-10 px-4"
          >
            {isBusy ? "Adding..." : "Add item"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
