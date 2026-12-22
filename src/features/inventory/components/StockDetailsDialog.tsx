import type { ReactNode } from "react";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  BookOpen,
  History,
  LoaderCircle,
  Printer,
  SlidersHorizontal,
} from "lucide-react";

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
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";

type StockDetailsDialogProps = {
  item: InventoryStockBalanceSummary;
  onClose: () => void;
  onReceive?: () => void;
  onIssue?: () => void;
  onAdjust?: () => void;
  onTransfer?: () => void;
  onHistory?: () => void;
  onStockCard?: () => void;
  onPrintLabel?: () => void;
};

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border py-2.5 last:border-b-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-right text-sm font-medium">{value}</dd>
    </div>
  );
}

function SummaryTile({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <div className="mt-1.5 text-base font-semibold">{value}</div>
    </div>
  );
}

function formatLastUpdated(value: string | null | undefined) {
  return value ? formatDateTime(value) : "—";
}

export default function StockDetailsDialog({
  item,
  onClose,
  onReceive,
  onIssue,
  onAdjust,
  onTransfer,
  onHistory,
  onStockCard,
  onPrintLabel,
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
  const hasQuickActions = Boolean(
    onReceive ||
      onIssue ||
      onAdjust ||
      onTransfer ||
      onHistory ||
      onStockCard ||
      onPrintLabel,
  );

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent className="max-w-2xl">
        <SheetHeader>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Stock record
          </p>
          <SheetTitle className="mt-1">{item.itemName}</SheetTitle>
          <SheetDescription className="mt-2 flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-medium text-foreground">
              {item.itemCode}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-xs font-medium text-foreground">
              {item.stockNumber}
            </span>
            <StockStatusBadge status={item.status} />
            <StatusBadge isActive={item.isActive} />
          </SheetDescription>
        </SheetHeader>

        {balanceQuery.isPending ? (
          <SheetBody className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading stock balance...
          </SheetBody>
        ) : balanceQuery.isError ? (
          <SheetBody className="space-y-4 text-center">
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
          </SheetBody>
        ) : (
          <SheetBody className="space-y-5">
            <div className="grid grid-cols-2 gap-3">
              <SummaryTile
                label="Quantity on hand"
                value={formatInventoryQuantity(
                  balanceQuery.data?.quantityOnHand ?? item.quantityOnHand,
                )}
              />
              <SummaryTile
                label="Reorder level"
                value={formatInventoryQuantity(item.reorderLevel)}
              />
              <SummaryTile
                label="Stock status"
                value={<StockStatusBadge status={item.status} />}
              />
              <SummaryTile
                label="Item status"
                value={<StatusBadge isActive={item.isActive} />}
              />
            </div>

            {hasQuickActions && (
              <section>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  Quick actions
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {onReceive && (
                    <Button
                      type="button"
                      onClick={onReceive}
                      className="h-10 justify-start px-3"
                    >
                      <ArrowDownToLine className="size-4" aria-hidden="true" />
                      Receive
                    </Button>
                  )}
                  {onIssue && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onIssue}
                      className="h-10 justify-start px-3"
                    >
                      <ArrowUpFromLine className="size-4" aria-hidden="true" />
                      Issue
                    </Button>
                  )}
                  {onAdjust && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onAdjust}
                      className="h-10 justify-start px-3"
                    >
                      <SlidersHorizontal
                        className="size-4"
                        aria-hidden="true"
                      />
                      Adjust
                    </Button>
                  )}
                  {onTransfer && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onTransfer}
                      className="h-10 justify-start px-3"
                    >
                      <ArrowLeftRight className="size-4" aria-hidden="true" />
                      Transfer
                    </Button>
                  )}
                  {onHistory && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onHistory}
                      className="h-10 justify-start px-3"
                    >
                      <History className="size-4" aria-hidden="true" />
                      History
                    </Button>
                  )}
                  {onStockCard && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onStockCard}
                      className="h-10 justify-start px-3"
                    >
                      <BookOpen className="size-4" aria-hidden="true" />
                      Stock card
                    </Button>
                  )}
                  {onPrintLabel && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={onPrintLabel}
                      className="h-10 justify-start px-3"
                    >
                      <Printer className="size-4" aria-hidden="true" />
                      Print label
                    </Button>
                  )}
                </div>
              </section>
            )}

            <Tabs defaultValue="overview">
              <TabsList>
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="locations">Locations</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="mt-3">
                <dl>
                  <DetailRow label="Item code" value={item.itemCode} />
                  <DetailRow
                    label="Stock number (barcode)"
                    value={
                      <span className="font-mono tracking-wide">
                        {item.stockNumber}
                      </span>
                    }
                  />
                  <DetailRow label="Item name" value={item.itemName} />
                  <DetailRow
                    label="Last updated"
                    value={formatLastUpdated(
                      balanceQuery.data?.lastUpdatedUtc ??
                        item.lastUpdatedUtc,
                    )}
                  />
                </dl>
              </TabsContent>

              <TabsContent value="locations" className="mt-3">
                <div className="rounded-lg border border-border bg-muted/30 p-3">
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
                              {formatInventoryQuantity(
                                balance.quantityOnHand,
                              )}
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
              </TabsContent>
            </Tabs>

            {!item.isActive && (
              <p className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
                This inventory item is inactive. Receive, issue, and adjust
                actions are unavailable until the item is restored.
              </p>
            )}
          </SheetBody>
        )}

        <SheetFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 px-4"
          >
            Close
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
