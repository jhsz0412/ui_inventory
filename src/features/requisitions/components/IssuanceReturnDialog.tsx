import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, LoaderCircle } from "lucide-react";

import { createIssuanceReturn } from "@/features/requisitions/api/requisition-api";
import {
  requisitionIssuancesQueryKey,
  requisitionsQueryKey,
} from "@/features/requisitions/hooks/use-requisitions";
import type {
  RequisitionIssuanceCorrection,
  RequisitionIssuanceDetail,
  RequisitionIssuanceReturn,
  CreateReturnItemRequest,
} from "@/features/requisitions/types/issuance";
import {
  createRequestId,
  getReturnableQuantity,
  mapCorrectedQuantities,
  sumReturnedByIssuanceItem,
  validateReturnQuantity,
} from "@/features/requisitions/utils/issuance";
import { getRequisitionErrorMessage } from "@/features/requisitions/utils/errors";
import {
  inventoryStockCardQueryKey,
  inventoryStockQueryKey,
} from "@/features/inventory/hooks/use-inventory-stock";
import { useStorageLocations } from "@/features/inventory/hooks/use-storage-locations";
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

type IssuanceReturnDialogProps = {
  issuance: RequisitionIssuanceDetail;
  returns: RequisitionIssuanceReturn[] | undefined;
  corrections: RequisitionIssuanceCorrection[] | undefined;
  onClose: () => void;
  onSuccess: (message: string) => void;
};

type LineDraft = {
  storageLocationId: string;
  quantity: string;
};

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Records a return against an issued warehouse document.
 *
 * The backend allows only a cumulative return up to the effective issued
 * quantity (the corrected quantity when a correction exists) and receives the
 * stock back at the selected storage location, creating a StockIn transaction.
 * It also refuses a return when the issuance is not in the `Issued` status.
 */
export default function IssuanceReturnDialog({
  issuance,
  returns,
  corrections,
  onClose,
  onSuccess,
}: IssuanceReturnDialogProps) {
  const queryClient = useQueryClient();
  const locationsQuery = useStorageLocations();

  const returnedTotals = useMemo(
    () => sumReturnedByIssuanceItem(returns),
    [returns],
  );
  const correctedQuantities = useMemo(
    () => mapCorrectedQuantities(corrections),
    [corrections],
  );

  const returnableItems = useMemo(
    () =>
      issuance.items
        .map((item) => ({
          item,
          returnable: getReturnableQuantity(
            item.quantityIssued,
            returnedTotals.get(item.id) ?? 0,
            correctedQuantities.get(item.id),
          ),
        }))
        .filter((entry) => entry.returnable > 0),
    [correctedQuantities, issuance.items, returnedTotals],
  );

  const activeLocations = useMemo(
    () => (locationsQuery.data ?? []).filter((location) => location.isActive),
    [locationsQuery.data],
  );

  const [drafts, setDrafts] = useState<Record<string, LineDraft>>({});
  const [remarks, setRemarks] = useState("");
  const [validationError, setValidationError] = useState("");

  function getDraft(itemId: string, defaultLocationId: string): LineDraft {
    return (
      drafts[itemId] ?? {
        storageLocationId: defaultLocationId,
        quantity: "",
      }
    );
  }

  function updateDraft(
    itemId: string,
    defaultLocationId: string,
    patch: Partial<LineDraft>,
  ) {
    setDrafts((current) => ({
      ...current,
      [itemId]: { ...getDraft(itemId, defaultLocationId), ...patch },
    }));
    setValidationError("");
  }

  const requestId = useMemo(() => createRequestId(), []);

  const returnMutation = useMutation({
    mutationFn: (items: CreateReturnItemRequest[]) =>
      createIssuanceReturn(issuance.id, {
        requestId,
        remarks: remarks.trim() || null,
        items,
      }),
    onSuccess: async (returnDocument) => {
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
        `Return ${returnDocument.referenceNumber} recorded. The returned stock was received at the selected storage location.`,
      );
    },
  });

  function handleSubmit() {
    setValidationError("");

    const items: CreateReturnItemRequest[] = [];

    for (const { item, returnable } of returnableItems) {
      const draft = getDraft(item.id, item.storageLocationId);
      const quantity = Number(draft.quantity);

      if (!draft.quantity.trim()) {
        continue;
      }

      if (!draft.storageLocationId) {
        setValidationError(
          `Select the storage location that receives the returned stock for "${item.itemName ?? "this item"}".`,
        );
        return;
      }

      const lineError = validateReturnQuantity(quantity, returnable);

      if (lineError) {
        setValidationError(
          `${item.itemName ?? "Item"}: ${lineError}`,
        );
        return;
      }

      items.push({
        issuanceItemId: item.id,
        storageLocationId: draft.storageLocationId,
        quantityReturned: quantity,
      });
    }

    if (items.length === 0) {
      setValidationError(
        "Enter a returned quantity for at least one item.",
      );
      return;
    }

    returnMutation.mutate(items);
  }

  const isBusy = returnMutation.isPending;
  const locationsError = locationsQuery.isError
    ? getRequisitionErrorMessage(
        locationsQuery.error,
        "Unable to load storage locations.",
      )
    : "";
  const mutationError = returnMutation.isError
    ? getRequisitionErrorMessage(
        returnMutation.error,
        "Unable to record the return.",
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
          <DialogTitle>Record a return</DialogTitle>
          <DialogDescription>
            Returned stock goes back to inventory with its own return reference
            and StockIn transaction. Quantities are limited to what was issued
            and has not been returned yet.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">{issuance.issuanceNumber}</p>
          <p className="mt-1 text-muted-foreground">
            RIS {issuance.requisitionNumber} · issued{" "}
            {issuance.issuedBy?.fullName ?? "—"}
          </p>
        </div>

        {locationsQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading storage locations...
          </div>
        ) : locationsError ? (
          <div
            role="alert"
            className="space-y-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <p>{locationsError}</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void locationsQuery.refetch()}
              className="h-8 px-3"
            >
              Retry
            </Button>
          </div>
        ) : returnableItems.length === 0 ? (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300">
            <p className="font-medium">Nothing is eligible for return</p>
            <p className="mt-1">
              Every issued line has already been returned in full, or the
              corrected quantity leaves nothing to return.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {returnableItems.map(({ item, returnable }) => {
              const draft = getDraft(item.id, item.storageLocationId);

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
                        {formatQuantity(returnedTotals.get(item.id) ?? 0)}
                        {correctedQuantities.has(item.id) &&
                          ` · Corrected to ${formatQuantity(
                            correctedQuantities.get(item.id),
                          )}`}
                      </p>
                    </div>
                    <p className="text-sm font-medium tabular-nums">
                      Returnable {formatQuantity(returnable)}
                    </p>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor={`return-location-${item.id}`}>
                        Return to storage location
                      </Label>
                      <select
                        id={`return-location-${item.id}`}
                        value={draft.storageLocationId}
                        onChange={(event) =>
                          updateDraft(
                            item.id,
                            item.storageLocationId,
                            {
                              storageLocationId: event.target.value,
                            },
                          )
                        }
                        className={selectClassName}
                        disabled={isBusy}
                      >
                        <option value="">Select a storage location</option>
                        {activeLocations.map((location) => (
                          <option key={location.id} value={location.id}>
                            {location.code} — {location.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor={`return-quantity-${item.id}`}>
                        Quantity to return
                      </Label>
                      <Input
                        id={`return-quantity-${item.id}`}
                        type="number"
                        min="0"
                        step="any"
                        inputMode="decimal"
                        value={draft.quantity}
                        onChange={(event) =>
                          updateDraft(item.id, item.storageLocationId, {
                            quantity: event.target.value,
                          })
                        }
                        className="h-10"
                        placeholder={`Up to ${formatQuantity(returnable)}`}
                        disabled={isBusy}
                      />
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="space-y-1.5">
              <Label htmlFor="return-remarks">Reason / remarks</Label>
              <textarea
                id="return-remarks"
                value={remarks}
                onChange={(event) => setRemarks(event.target.value)}
                rows={2}
                maxLength={500}
                className="w-full rounded-lg border border-input bg-background px-2.5 py-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                placeholder="Why are the items being returned?"
                disabled={isBusy}
              />
              <p className="text-xs text-muted-foreground">
                The backend records this remark on the return document. It has
                no separate return-reason field.
              </p>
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
            disabled={isBusy || returnableItems.length === 0}
            className="h-10 px-4"
          >
            {isBusy ? "Recording..." : "Record return"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
