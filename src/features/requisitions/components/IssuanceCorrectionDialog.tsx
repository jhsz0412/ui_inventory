import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { createIssuanceCorrection } from "@/features/requisitions/api/requisition-api";
import {
  requisitionIssuancesQueryKey,
  requisitionsQueryKey,
} from "@/features/requisitions/hooks/use-requisitions";
import type {
  RequisitionIssuanceCorrection,
  RequisitionIssuanceDetail,
  RequisitionIssuanceReturn,
  CreateCorrectionItemRequest,
} from "@/features/requisitions/types/issuance";
import {
  createRequestId,
  mapCorrectedQuantities,
  sumReturnedByIssuanceItem,
  validateCorrectedQuantity,
} from "@/features/requisitions/utils/issuance";
import { getRequisitionErrorMessage } from "@/features/requisitions/utils/errors";
import {
  inventoryStockCardQueryKey,
  inventoryStockQueryKey,
} from "@/features/inventory/hooks/use-inventory-stock";
import { formatQuantity } from "@/features/planning/shared/utils/format";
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

type IssuanceCorrectionDialogProps = {
  issuance: RequisitionIssuanceDetail;
  returns: RequisitionIssuanceReturn[] | undefined;
  corrections: RequisitionIssuanceCorrection[] | undefined;
  /** False when the caller lacks requisitions.returns.read. */
  canReadReturns: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
};

/**
 * Corrects the issued quantity of an issuance line.
 *
 * A correction is an audited compensating document, not a rewrite: the backend
 * keeps the original quantity, records the difference, and creates the matching
 * StockIn or StockOut movement. Each issuance line can be corrected once, and
 * the corrected quantity cannot drop below what was already returned.
 */
export default function IssuanceCorrectionDialog({
  issuance,
  returns,
  corrections,
  canReadReturns,
  onClose,
  onSuccess,
}: IssuanceCorrectionDialogProps) {
  const queryClient = useQueryClient();

  const returnedTotals = useMemo(
    () => sumReturnedByIssuanceItem(returns),
    [returns],
  );
  const correctedQuantities = useMemo(
    () => mapCorrectedQuantities(corrections),
    [corrections],
  );

  const correctableItems = useMemo(
    () =>
      issuance.items.filter((item) => !correctedQuantities.has(item.id)),
    [correctedQuantities, issuance.items],
  );

  const [quantities, setQuantities] = useState<Record<string, string>>({});
  const [remarks, setRemarks] = useState("");
  const [validationError, setValidationError] = useState("");

  const requestId = useMemo(() => createRequestId(), []);

  const correctionMutation = useMutation({
    mutationFn: (items: CreateCorrectionItemRequest[]) =>
      createIssuanceCorrection(issuance.id, {
        requestId,
        remarks: remarks.trim() || null,
        items,
      }),
    onSuccess: async (correction) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: requisitionIssuancesQueryKey,
        }),
        queryClient.invalidateQueries({ queryKey: requisitionsQueryKey }),
        queryClient.invalidateQueries({ queryKey: inventoryStockQueryKey }),
        queryClient.invalidateQueries({
          queryKey: inventoryStockCardQueryKey,
        }),
      ]);

      onSuccess(
        `Correction ${correction.referenceNumber} recorded. Stock was adjusted by the corrected difference.`,
      );
    },
  });

  function handleSubmit() {
    setValidationError("");

    const items: CreateCorrectionItemRequest[] = [];

    for (const item of correctableItems) {
      const rawQuantity = quantities[item.id] ?? "";

      if (!rawQuantity.trim()) {
        continue;
      }

      const correctedQuantity = Number(rawQuantity);
      const lineError = validateCorrectedQuantity(
        correctedQuantity,
        item.quantityIssued,
        returnedTotals.get(item.id) ?? 0,
      );

      if (lineError) {
        setValidationError(`${item.itemName ?? "Item"}: ${lineError}`);
        return;
      }

      items.push({
        issuanceItemId: item.id,
        correctedQuantity,
      });
    }

    if (items.length === 0) {
      setValidationError(
        "Enter a corrected quantity for at least one item.",
      );
      return;
    }

    correctionMutation.mutate(items);
  }

  const isBusy = correctionMutation.isPending;
  const mutationError = correctionMutation.isError
    ? getRequisitionErrorMessage(
        correctionMutation.error,
        "Unable to record the correction.",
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
      <DialogContent className="max-w-3xl" showCloseButton={!isBusy}>
        <DialogHeader>
          <DialogTitle>Correct the issued quantity</DialogTitle>
          <DialogDescription>
            A correction adds an audited document with a compensating stock
            movement. The original issuance line is never changed or deleted.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">{issuance.issuanceNumber}</p>
          <p className="mt-1 text-muted-foreground">
            RIS {issuance.requisitionNumber}
          </p>
        </div>

        {!canReadReturns && (
          <p className="rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
            Return history is not visible to you. The backend still refuses a
            corrected quantity below the quantity already returned.
          </p>
        )}

        {correctableItems.length === 0 ? (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300">
            <p className="font-medium">Nothing left to correct</p>
            <p className="mt-1">
              Every line on this issuance has already been corrected once.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {correctableItems.map((item) => {
              const returned = returnedTotals.get(item.id) ?? 0;
              const entered = Number(quantities[item.id] ?? "");
              const isInvalid =
                Number.isFinite(entered) &&
                (entered === item.quantityIssued || entered < returned);

              return (
                <div
                  key={item.id}
                  className="rounded-lg border border-border p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{item.itemName ?? "Item"}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Issued {formatQuantity(item.quantityIssued)} · Returned{" "}
                        {canReadReturns ? formatQuantity(returned) : "—"} ·{" "}
                        {item.storageLocationCode ?? "—"}{" "}
                        {item.storageLocationName
                          ? `— ${item.storageLocationName}`
                          : ""}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <Label
                        htmlFor={`correction-quantity-${item.id}`}
                        className="text-xs"
                      >
                        Corrected quantity
                      </Label>
                      <Input
                        id={`correction-quantity-${item.id}`}
                        type="number"
                        min="0"
                        step="any"
                        inputMode="decimal"
                        value={quantities[item.id] ?? ""}
                        onChange={(event) => {
                          setQuantities((current) => ({
                            ...current,
                            [item.id]: event.target.value,
                          }));
                          setValidationError("");
                        }}
                        className="h-10"
                        aria-invalid={isInvalid}
                        disabled={isBusy}
                      />
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="space-y-1.5">
              <Label htmlFor="correction-remarks">Reason / remarks</Label>
              <textarea
                id="correction-remarks"
                value={remarks}
                onChange={(event) => setRemarks(event.target.value)}
                rows={2}
                maxLength={500}
                className="w-full rounded-lg border border-input bg-background px-2.5 py-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                placeholder="Explain why the issued quantity is incorrect"
                disabled={isBusy}
              />
            </div>
          </div>
        )}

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
            disabled={isBusy || correctableItems.length === 0}
            className="h-10 px-4"
          >
            {isBusy ? "Recording..." : "Record correction"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
