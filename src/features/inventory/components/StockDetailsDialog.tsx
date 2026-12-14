import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

import StockStatusBadge from "@/features/inventory/components/StockStatusBadge";
import {
  useInventoryLocationStockBalances,
  useInventoryStockBalance,
} from "@/features/inventory/hooks/use-inventory-stock";
import { useStorageLocations } from "@/features/inventory/hooks/use-storage-locations";
import { INVENTORY_PERMISSIONS } from "@/features/inventory/permissions";
import type { InventoryStockBalanceSummary } from "@/features/inventory/types/inventory-stock";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import { formatInventoryQuantity } from "@/features/inventory/utils/quantity";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type StockDetailsDialogProps = {
  item: InventoryStockBalanceSummary;
  onClose: () => void;
};

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-border py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{value}</dd>
    </div>
  );
}

function formatLastUpdated(value: string | null | undefined) {
  return value ? formatDateTime(value) : "—";
}

export default function StockDetailsDialog({
  item,
  onClose,
}: StockDetailsDialogProps) {
  const { hasPermission } = usePermissions();
  const canReadLocations = hasPermission(
    INVENTORY_PERMISSIONS.storageLocationsRead,
  );
  const balanceQuery = useInventoryStockBalance(item.inventoryItemId);
  const locationBalancesQuery = useInventoryLocationStockBalances(
    item.inventoryItemId,
  );
  const locationsQuery = useStorageLocations({
    enabled: canReadLocations,
  });

  const locationById = new Map(
    (locationsQuery.data ?? []).map((location) => [
      location.id,
      location,
    ]),
  );
  const locationBalances = locationBalancesQuery.data ?? [];

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Stock details</DialogTitle>
          <DialogDescription>
            Review the current stock balance and item information.
          </DialogDescription>
        </DialogHeader>

        {balanceQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading stock balance...
          </div>
        ) : balanceQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load the stock balance</p>
            <p className="text-sm text-muted-foreground">
              {getInventoryErrorMessage(
                balanceQuery.error,
                "An unexpected error occurred.",
              )}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void balanceQuery.refetch()}
              className="h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : (
          <div>
            <dl>
              <DetailRow label="Item code" value={item.itemCode} />
              <DetailRow label="Item name" value={item.itemName} />
              <DetailRow
                label="Quantity on hand"
                value={formatInventoryQuantity(
                  balanceQuery.data?.quantityOnHand ?? item.quantityOnHand,
                )}
              />
              <DetailRow
                label="Reorder level"
                value={formatInventoryQuantity(item.reorderLevel)}
              />
              <DetailRow
                label="Stock status"
                value={<StockStatusBadge status={item.status} />}
              />
              <DetailRow
                label="Item status"
                value={<StatusBadge isActive={item.isActive} />}
              />
              <DetailRow
                label="Last updated"
                value={formatLastUpdated(
                  balanceQuery.data?.lastUpdatedUtc ?? item.lastUpdatedUtc,
                )}
              />
            </dl>

            <div className="mt-4 rounded-md border border-border bg-muted/40 p-3">
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Stock by storage location
                </p>
                {locationBalancesQuery.isFetching && (
                  <LoaderCircle
                    className="size-3.5 animate-spin text-muted-foreground"
                    aria-hidden="true"
                  />
                )}
              </div>

              {locationBalancesQuery.isError ? (
                <p className="mt-2 text-sm text-destructive">
                  {getInventoryErrorMessage(
                    locationBalancesQuery.error,
                    "Unable to load per-location balances.",
                  )}
                </p>
              ) : locationBalances.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">
                  No storage location has received this item yet.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-border">
                  {locationBalances.map((balance) => {
                    const location = locationById.get(
                      balance.storageLocationId,
                    );

                    return (
                      <li
                        key={balance.id}
                        className="flex items-center justify-between gap-4 py-2 text-sm"
                      >
                        <span className="text-muted-foreground">
                          {location
                            ? `${location.code} — ${location.name}`
                            : balance.storageLocationId}
                        </span>
                        <span className="font-medium">
                          {formatInventoryQuantity(balance.quantityOnHand)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}

              {!canReadLocations && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Storage location names require the
                  inventory.storage-locations.read permission.
                </p>
              )}
            </div>

            {!item.isActive && (
              <p className="mt-4 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
                This inventory item is inactive. Receive, issue, and adjust
                actions are unavailable until the item is restored.
              </p>
            )}
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 px-4"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
