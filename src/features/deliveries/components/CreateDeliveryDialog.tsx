import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, LoaderCircle } from "lucide-react";

import { createDelivery } from "@/features/deliveries/api/delivery-api";
import { deliveriesQueryKey } from "@/features/deliveries/hooks/use-deliveries";
import type { CreateDeliveryItemRequest } from "@/features/deliveries/types/delivery";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { requisitionsQueryKey } from "@/features/requisitions/hooks/use-requisitions";
import { useRequisitions } from "@/features/requisitions/hooks/use-requisitions";
import { useDeliveries } from "@/features/deliveries/hooks/use-deliveries";
import { useStorageLocations } from "@/features/inventory/hooks/use-storage-locations";
import { formatQuantity } from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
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

type CreateDeliveryDialogProps = {
  onClose: () => void;
  onSuccess: (message: string) => void;
};

type LineDraft = {
  storageLocationId: string;
  quantityPrepared: string;
};

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

/** The backend accepts deliveries only for these requisition statuses. */
const DELIVERABLE_STATUSES = ["Approved", "FulfillmentInProgress"];

const CANCELLED_DELIVERY_STATUS = 4;

/**
 * Prepares a delivery for an approved requisition.
 *
 * The backend validates that each inventory item belongs to the requisition and
 * that the cumulative prepared quantity never exceeds the requested quantity,
 * counting every non-cancelled delivery. Dispatching the delivery is a separate
 * step that deducts the stock.
 */
export default function CreateDeliveryDialog({
  onClose,
  onSuccess,
}: CreateDeliveryDialogProps) {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const requisitionsQuery = useRequisitions();
  const deliveriesQuery = useDeliveries();
  const locationsQuery = useStorageLocations();

  const [requisitionId, setRequisitionId] = useState("");
  const [drafts, setDrafts] = useState<Record<string, LineDraft>>({});
  const [remarks, setRemarks] = useState("");
  const [validationError, setValidationError] = useState("");

  const eligibleRequisitions = useMemo(
    () =>
      (requisitionsQuery.data ?? []).filter((requisition) =>
        DELIVERABLE_STATUSES.includes(requisition.status),
      ),
    [requisitionsQuery.data],
  );

  const selectedRequisition = eligibleRequisitions.find(
    (requisition) => requisition.id === requisitionId,
  );

  const activeLocations = useMemo(
    () => (locationsQuery.data ?? []).filter((location) => location.isActive),
    [locationsQuery.data],
  );

  /** Requested quantity per inventory item, grouped exactly like the backend. */
  const requestedByItem = useMemo(() => {
    const totals = new Map<
      string,
      { quantity: number; name: string | null; stockNumber: string | null }
    >();

    for (const item of selectedRequisition?.items ?? []) {
      const current = totals.get(item.inventoryItemId);

      totals.set(item.inventoryItemId, {
        quantity: (current?.quantity ?? 0) + item.quantityRequested,
        name: current?.name ?? item.itemName,
        stockNumber: current?.stockNumber ?? item.stockNumber,
      });
    }

    return totals;
  }, [selectedRequisition]);

  /** Already prepared quantity per inventory item for the selected requisition. */
  const preparedByItem = useMemo(() => {
    const totals = new Map<string, number>();

    for (const delivery of deliveriesQuery.data ?? []) {
      if (
        delivery.requisitionId !== requisitionId ||
        delivery.status === CANCELLED_DELIVERY_STATUS
      ) {
        continue;
      }

      for (const item of delivery.items) {
        totals.set(
          item.inventoryItemId,
          (totals.get(item.inventoryItemId) ?? 0) + item.quantityPrepared,
        );
      }
    }

    return totals;
  }, [deliveriesQuery.data, requisitionId]);

  const employeeId = user?.employeeId ?? "";

  const createMutation = useMutation({
    mutationFn: (items: CreateDeliveryItemRequest[]) =>
      createDelivery({
        requisitionId,
        preparedByEmployeeId: employeeId,
        remarks: remarks.trim() || null,
        items,
      }),
    onSuccess: async (delivery) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: deliveriesQueryKey }),
        queryClient.invalidateQueries({ queryKey: requisitionsQueryKey }),
      ]);

      onSuccess(`Delivery ${delivery.deliveryNumber} prepared.`);
    },
  });

  function updateDraft(itemId: string, patch: Partial<LineDraft>) {
    setDrafts((current) => {
      const existing: LineDraft = current[itemId] ?? {
        storageLocationId: "",
        quantityPrepared: "",
      };

      return { ...current, [itemId]: { ...existing, ...patch } };
    });
    setValidationError("");
  }

  function handleSubmit() {
    setValidationError("");

    if (!selectedRequisition) {
      setValidationError("Select an approved requisition.");
      return;
    }

    if (!employeeId) {
      setValidationError(
        "Your account is not linked to an employee record, so a delivery cannot be prepared.",
      );
      return;
    }

    const items: CreateDeliveryItemRequest[] = [];

    for (const [inventoryItemId, requested] of requestedByItem) {
      const draft = drafts[inventoryItemId];
      const rawQuantity = draft?.quantityPrepared ?? "";

      if (!rawQuantity.trim() && !draft?.storageLocationId) {
        continue;
      }

      const quantity = Number(rawQuantity);
      const remaining = Math.max(
        0,
        requested.quantity - (preparedByItem.get(inventoryItemId) ?? 0),
      );

      if (!draft?.storageLocationId) {
        setValidationError(
          `Select the storage location that prepares "${requested.name ?? "the item"}".`,
        );
        return;
      }

      if (!Number.isFinite(quantity) || quantity <= 0) {
        setValidationError("Prepared quantity must be greater than zero.");
        return;
      }

      if (quantity > remaining) {
        setValidationError(
          `Prepared quantity for "${requested.name ?? "the item"}" cannot exceed the remaining quantity of ${formatQuantity(remaining)}.`,
        );
        return;
      }

      items.push({
        inventoryItemId,
        storageLocationId: draft.storageLocationId,
        quantityPrepared: quantity,
      });
    }

    if (items.length === 0) {
      setValidationError(
        "Enter a prepared quantity for at least one item.",
      );
      return;
    }

    createMutation.mutate(items);
  }

  const isBusy = createMutation.isPending;
  const locationsError = locationsQuery.isError
    ? getApiErrorMessage(locationsQuery.error, "Unable to load storage locations.")
    : "";
  const mutationError = createMutation.isError
    ? getApiErrorMessage(
        createMutation.error,
        "Unable to prepare the delivery.",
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
          <DialogTitle>Prepare a delivery</DialogTitle>
          <DialogDescription>
            A delivery can only be prepared for an approved requisition of your
            own department. Dispatching it later deducts the stock.
          </DialogDescription>
        </DialogHeader>

        {requisitionsQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading requisitions...
          </div>
        ) : requisitionsQuery.isError ? (
          <div
            role="alert"
            className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {getApiErrorMessage(
              requisitionsQuery.error,
              "Unable to load requisitions.",
            )}
          </div>
        ) : eligibleRequisitions.length === 0 ? (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300">
            <p className="font-medium">No requisition can be delivered</p>
            <p className="mt-1">
              A delivery needs a requisition with the Approved or Fulfillment in
              progress status in your department.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="delivery-requisition">Requisition</Label>
              <select
                id="delivery-requisition"
                value={requisitionId}
                onChange={(event) => {
                  setRequisitionId(event.target.value);
                  setDrafts({});
                  setValidationError("");
                }}
                className={selectClassName}
                disabled={isBusy}
              >
                <option value="">Select an approved requisition</option>
                {eligibleRequisitions.map((requisition) => (
                  <option key={requisition.id} value={requisition.id}>
                    {requisition.requisitionNumber} —{" "}
                    {requisition.department?.name ?? "Department"} (
                    {requisition.status})
                  </option>
                ))}
              </select>
            </div>

            {selectedRequisition && (
              <>
                {locationsError ? (
                  <div className="space-y-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                    <p>{locationsError}</p>
                    <p>
                      Preparing a delivery requires the
                      inventory.storage-locations.read permission.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {[...requestedByItem.entries()].map(
                      ([inventoryItemId, requested]) => {
                        const draft = drafts[inventoryItemId];
                        const prepared = preparedByItem.get(inventoryItemId) ?? 0;
                        const remaining = Math.max(
                          0,
                          requested.quantity - prepared,
                        );

                        return (
                          <div
                            key={inventoryItemId}
                            className="rounded-lg border border-border p-4"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <p className="font-medium">
                                  {requested.name ?? "Item"}
                                </p>
                                <p className="mt-1 text-xs text-muted-foreground">
                                  {requested.stockNumber ?? "—"} · Requested{" "}
                                  {formatQuantity(requested.quantity)} ·
                                  Already prepared {formatQuantity(prepared)}
                                </p>
                              </div>
                              <p className="text-sm font-medium tabular-nums">
                                Remaining {formatQuantity(remaining)}
                              </p>
                            </div>

                            <div className="mt-3 grid gap-3 sm:grid-cols-2">
                              <div className="space-y-1.5">
                                <Label
                                  htmlFor={`delivery-location-${inventoryItemId}`}
                                >
                                  Storage location
                                </Label>
                                <select
                                  id={`delivery-location-${inventoryItemId}`}
                                  value={draft?.storageLocationId ?? ""}
                                  onChange={(event) =>
                                    updateDraft(inventoryItemId, {
                                      storageLocationId: event.target.value,
                                    })
                                  }
                                  className={selectClassName}
                                  disabled={isBusy}
                                >
                                  <option value="">
                                    Select a storage location
                                  </option>
                                  {activeLocations.map((location) => (
                                    <option
                                      key={location.id}
                                      value={location.id}
                                    >
                                      {location.code} — {location.name}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <div className="space-y-1.5">
                                <Label
                                  htmlFor={`delivery-quantity-${inventoryItemId}`}
                                >
                                  Quantity to prepare
                                </Label>
                                <Input
                                  id={`delivery-quantity-${inventoryItemId}`}
                                  type="number"
                                  min="0"
                                  step="any"
                                  inputMode="decimal"
                                  value={draft?.quantityPrepared ?? ""}
                                  onChange={(event) =>
                                    updateDraft(inventoryItemId, {
                                      quantityPrepared: event.target.value,
                                    })
                                  }
                                  className="h-10"
                                  placeholder={`Up to ${formatQuantity(remaining)}`}
                                  disabled={isBusy}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      },
                    )}
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="delivery-remarks">Remarks</Label>
                  <textarea
                    id="delivery-remarks"
                    value={remarks}
                    onChange={(event) => setRemarks(event.target.value)}
                    rows={2}
                    maxLength={500}
                    className="w-full rounded-lg border border-input bg-background px-2.5 py-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                    placeholder="Optional delivery remarks"
                    disabled={isBusy}
                  />
                </div>
              </>
            )}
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
            disabled={
              isBusy ||
              !selectedRequisition ||
              Boolean(locationsError) ||
              activeLocations.length === 0
            }
            className="h-10 px-4"
          >
            {isBusy ? "Preparing..." : "Prepare delivery"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
