import { useMemo, useState } from "react";
import { useMutation, useQueries, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, LoaderCircle } from "lucide-react";

import { createRequisitionIssuance } from "@/features/requisitions/api/requisition-api";
import {
  requisitionIssuancesQueryKey,
  requisitionsQueryKey,
} from "@/features/requisitions/hooks/use-requisitions";
import type { Requisition } from "@/features/requisitions/types/requisition";
import type { CreateIssuanceItemRequest } from "@/features/requisitions/types/issuance";
import {
  createRequestId,
  getIssuableQuantity,
  validateIssuedQuantity,
} from "@/features/requisitions/utils/issuance";
import { getRequisitionErrorMessage } from "@/features/requisitions/utils/errors";
import { getInventoryLocationStockBalances } from "@/features/inventory/api/inventory-api";
import {
  inventoryStockCardQueryKey,
  inventoryStockQueryKey,
} from "@/features/inventory/hooks/use-inventory-stock";
import { useStorageLocations } from "@/features/inventory/hooks/use-storage-locations";
import { useWarehouses } from "@/features/inventory/hooks/use-warehouses";
import { INVENTORY_PERMISSIONS } from "@/features/inventory/permissions";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { ppmpsQueryKey } from "@/features/planning/hooks/use-ppmps";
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

type IssueRequisitionDialogProps = {
  requisition: Requisition;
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
 * Warehouse issuance against an approved requisition.
 *
 * Each line links a requisition item to the storage location the stock leaves,
 * because the backend deducts the location balance, the aggregate balance and
 * the StockOut transaction in one SQL transaction. The dialog never writes
 * stock itself and never exceeds the remaining quantity or the stock on hand.
 */
export default function IssueRequisitionDialog({
  requisition,
  onClose,
  onSuccess,
}: IssueRequisitionDialogProps) {
  const queryClient = useQueryClient();
  const { hasPermission } = usePermissions();

  const canReadStock = hasPermission(INVENTORY_PERMISSIONS.stockRead);
  const issuableItems = useMemo(
    () =>
      requisition.items
        .map((item) => ({ item, remaining: getIssuableQuantity(item) }))
        .filter((entry) => entry.remaining > 0),
    [requisition.items],
  );

  const locationsQuery = useStorageLocations();
  const warehousesQuery = useWarehouses({
    enabled: hasPermission(INVENTORY_PERMISSIONS.warehousesRead),
  });

  const balanceQueries = useQueries({
    queries: issuableItems.map(({ item }) => ({
      queryKey: [
        ...inventoryStockQueryKey,
        "locations",
        item.inventoryItemId,
      ],
      queryFn: () => getInventoryLocationStockBalances(item.inventoryItemId),
      enabled: canReadStock,
      staleTime: 0,
    })),
  });

  const warehouseById = useMemo(
    () =>
      new Map(
        (warehousesQuery.data ?? []).map((warehouse) => [
          warehouse.id,
          warehouse,
        ]),
      ),
    [warehousesQuery.data],
  );

  const activeLocations = useMemo(
    () => (locationsQuery.data ?? []).filter((location) => location.isActive),
    [locationsQuery.data],
  );

  /** Storage location id -> stock on hand, per requisition item. */
  const balancesByItem = useMemo(
    () =>
      issuableItems.map((_, index) =>
        new Map(
          (balanceQueries[index]?.data ?? []).map((balance) => [
            balance.storageLocationId,
            balance.quantityOnHand,
          ]),
        ),
      ),
    [balanceQueries, issuableItems],
  );

  const [drafts, setDrafts] = useState<Record<string, LineDraft>>({});
  const [remarks, setRemarks] = useState("");
  const [validationError, setValidationError] = useState("");

  function getDraft(itemId: string): LineDraft {
    return drafts[itemId] ?? { storageLocationId: "", quantity: "" };
  }

  function updateDraft(itemId: string, patch: Partial<LineDraft>) {
    setDrafts((current) => ({
      ...current,
      [itemId]: { ...getDraft(itemId), ...patch },
    }));
    setValidationError("");
  }

  function buildItems(): CreateIssuanceItemRequest[] {
    return issuableItems
      .map(({ item }) => {
        const draft = getDraft(item.id);

        if (!draft.quantity.trim() && !draft.storageLocationId) {
          return null;
        }

        return {
          requisitionItemId: item.id,
          storageLocationId: draft.storageLocationId,
          quantityIssued: Number(draft.quantity),
        };
      })
      .filter((line): line is CreateIssuanceItemRequest => line !== null);
  }

  // One idempotency identifier per dialog session keeps a retry of the same
  // payload safe; the dialog closes after a success.
  const requestId = useMemo(() => createRequestId(), []);

  const issuanceMutation = useMutation({
    mutationFn: (items: CreateIssuanceItemRequest[]) =>
      createRequisitionIssuance(requisition.id, {
        requestId,
        remarks: remarks.trim() || null,
        items,
      }),
    onSuccess: async (issuance) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: requisitionsQueryKey }),
        queryClient.invalidateQueries({
          queryKey: requisitionIssuancesQueryKey,
        }),
        queryClient.invalidateQueries({ queryKey: inventoryStockQueryKey }),
        queryClient.invalidateQueries({
          queryKey: inventoryStockCardQueryKey,
        }),
        // Issuing stock fulfils PPMP quantity and budget, so cached
        // utilization values are stale.
        queryClient.invalidateQueries({ queryKey: ppmpsQueryKey }),
      ]);

      onSuccess(
        `Warehouse issuance ${issuance.issuanceNumber} recorded. Stock was issued from the selected storage locations.`,
      );
    },
  });

  function handleSubmit() {
    setValidationError("");

    if (issuableItems.length === 0) {
      setValidationError(
        "Every item on this requisition is already fulfilled.",
      );
      return;
    }

    const lines = buildItems();

    if (lines.length === 0) {
      setValidationError(
        "Select a storage location and enter an issued quantity for at least one item.",
      );
      return;
    }

    const seenLocations = new Set<string>();

    for (const { item, remaining } of issuableItems) {
      const draft = getDraft(item.id);
      const quantity = Number(draft.quantity);

      if (!draft.quantity.trim() && !draft.storageLocationId) {
        continue;
      }

      if (!draft.storageLocationId) {
        setValidationError(
          `Select the storage location that issues "${item.itemName ?? "this item"}".`,
        );
        return;
      }

      if (!draft.quantity.trim()) {
        setValidationError(
          `Enter the issued quantity for "${item.itemName ?? "this item"}".`,
        );
        return;
      }

      const balanceIndex = issuableItems.findIndex(
        (entry) => entry.item.id === item.id,
      );
      const availableAtLocation =
        canReadStock && balanceIndex >= 0
          ? (balancesByItem[balanceIndex]?.get(draft.storageLocationId) ?? 0)
          : null;

      const lineError = validateIssuedQuantity(
        quantity,
        remaining,
        availableAtLocation,
      );

      if (lineError) {
        setValidationError(
          `${item.itemName ?? "Item"}: ${lineError}`,
        );
        return;
      }

      // The backend rejects the same inventory item and storage location twice
      // in one document, which can happen when two requisition items share an
      // inventory item.
      const locationKey = `${item.inventoryItemId}:${draft.storageLocationId}`;

      if (seenLocations.has(locationKey)) {
        setValidationError(
          "Two lines use the same inventory item and storage location. Use a different storage location for one of them.",
        );
        return;
      }

      seenLocations.add(locationKey);
    }

    issuanceMutation.mutate(lines);
  }

  const isBusy = issuanceMutation.isPending;
  const locationsError = locationsQuery.isError
    ? getRequisitionErrorMessage(
        locationsQuery.error,
        "Unable to load storage locations.",
      )
    : "";
  const mutationError = issuanceMutation.isError
    ? getRequisitionErrorMessage(
        issuanceMutation.error,
        "Unable to record the warehouse issuance.",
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
      <DialogContent className="max-w-4xl" showCloseButton={!isBusy}>
        <DialogHeader>
          <DialogTitle>Issue items from the warehouse</DialogTitle>
          <DialogDescription>
            The backend deducts the stock from each selected storage location and
            updates the requisition fulfilled quantities in one transaction.
            Partial issuance is supported.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">{requisition.requisitionNumber}</p>
          <p className="mt-1 text-muted-foreground">
            {requisition.department?.name ?? "—"} ·{" "}
            {requisition.fiscalYear?.code ?? "—"}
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
            <p>
              Issuing stock requires the inventory.storage-locations.read
              permission.
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void locationsQuery.refetch()}
              className="h-8 px-3"
            >
              Retry
            </Button>
          </div>
        ) : activeLocations.length === 0 ? (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300">
            <p className="font-medium">No active storage location</p>
            <p className="mt-1">
              Stock can only be issued from an active storage location. Ask an
              administrator to create one.
            </p>
          </div>
        ) : issuableItems.length === 0 ? (
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300">
            <p className="font-medium">Nothing left to issue</p>
            <p className="mt-1">
              Every item on this requisition has already been fulfilled.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {issuableItems.map(({ item, remaining }, index) => {
              const draft = getDraft(item.id);
              const balances = balancesByItem[index];
              const quantity = Number(draft.quantity);
              const availableAtLocation = draft.storageLocationId
                ? (balances?.get(draft.storageLocationId) ?? 0)
                : null;

              return (
                <div
                  key={item.id}
                  className="rounded-lg border border-border p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">
                        {item.itemName ?? "Item"}{" "}
                        <span className="text-xs font-normal text-muted-foreground">
                          {item.stockNumber ? `· ${item.stockNumber}` : ""}
                        </span>
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        UOM {item.unitOfMeasureCode ?? "—"} · Requested{" "}
                        {formatQuantity(item.quantityRequested)} · Fulfilled{" "}
                        {formatQuantity(item.fulfilledQuantity)}
                      </p>
                    </div>
                    <p className="text-sm font-medium tabular-nums">
                      Remaining {formatQuantity(remaining)}
                    </p>
                  </div>

                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor={`issue-location-${item.id}`}>
                        Storage location{" "}
                        <span className="text-destructive" aria-hidden="true">
                          *
                        </span>
                      </Label>
                      <select
                        id={`issue-location-${item.id}`}
                        value={draft.storageLocationId}
                        onChange={(event) =>
                          updateDraft(item.id, {
                            storageLocationId: event.target.value,
                          })
                        }
                        className={selectClassName}
                        disabled={isBusy}
                      >
                        <option value="">Select a storage location</option>
                        {activeLocations.map((location) => {
                          const warehouse = warehouseById.get(
                            location.warehouseId,
                          );
                          const onHand = balances?.get(location.id);
                          const prefix = warehouse ? `${warehouse.code} / ` : "";
                          const suffix =
                            onHand === undefined
                              ? ""
                              : ` (${formatQuantity(onHand)} on hand)`;

                          return (
                            <option key={location.id} value={location.id}>
                              {prefix}
                              {location.code} — {location.name}
                              {suffix}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor={`issue-quantity-${item.id}`}>
                        Quantity to issue{" "}
                        <span className="text-destructive" aria-hidden="true">
                          *
                        </span>
                      </Label>
                      <Input
                        id={`issue-quantity-${item.id}`}
                        type="number"
                        min="0"
                        step="any"
                        inputMode="decimal"
                        value={draft.quantity}
                        onChange={(event) =>
                          updateDraft(item.id, {
                            quantity: event.target.value,
                          })
                        }
                        className="h-10"
                        disabled={isBusy}
                        placeholder={`Up to ${formatQuantity(remaining)}`}
                      />
                      {draft.storageLocationId && availableAtLocation !== null && (
                        <p
                          className={
                            quantity > availableAtLocation
                              ? "text-xs text-destructive"
                              : "text-xs text-muted-foreground"
                          }
                        >
                          Stock at the selected location:{" "}
                          {formatQuantity(availableAtLocation)}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="space-y-1.5">
              <Label htmlFor="issuance-remarks">Remarks</Label>
              <textarea
                id="issuance-remarks"
                value={remarks}
                onChange={(event) => setRemarks(event.target.value)}
                rows={2}
                maxLength={500}
                className="w-full rounded-lg border border-input bg-background px-2.5 py-2 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                placeholder="Optional remarks printed on the issuance document"
                disabled={isBusy}
              />
            </div>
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

        {mutationError && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium">Issuance rejected</p>
              <p className="mt-1">{mutationError}</p>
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
            type="button"
            onClick={handleSubmit}
            disabled={
              isBusy ||
              locationsQuery.isPending ||
              Boolean(locationsError) ||
              activeLocations.length === 0 ||
              issuableItems.length === 0
            }
            className="h-10 px-4"
          >
            {isBusy ? "Issuing..." : "Record issuance"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
