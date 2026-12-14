import { useMemo } from "react";

import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { useInventoryLocationStockBalances } from "@/features/inventory/hooks/use-inventory-stock";
import { useStorageLocations } from "@/features/inventory/hooks/use-storage-locations";
import { useWarehouses } from "@/features/inventory/hooks/use-warehouses";
import { INVENTORY_PERMISSIONS } from "@/features/inventory/permissions";
import { formatInventoryQuantity } from "@/features/inventory/utils/quantity";

export type StockLocationOption = {
  id: string;
  label: string;
  quantityOnHand: number | null;
};

type UseStockLocationOptionsOptions = {
  /** Item whose per-location balances should be loaded. */
  itemId?: string;
  /** Only offer locations that already have a balance row. */
  requireBalance?: boolean;
  /** Only offer locations whose balance is greater than zero. */
  requireStock?: boolean;
  excludeLocationId?: string;
  enabled?: boolean;
};

/**
 * Builds the storage-location options used by the stock dialogs.
 *
 * Storage-location labels need `inventory.storage-locations.read`. When the
 * caller only has stock permissions, the warehouse name is omitted rather
 * than failing the whole dialog.
 */
export function useStockLocationOptions(
  options: UseStockLocationOptionsOptions = {},
) {
  const { hasPermission } = usePermissions();
  const enabled = options.enabled ?? true;
  const needsBalances = Boolean(
    options.itemId && (options.requireBalance || options.requireStock),
  );

  const locationsQuery = useStorageLocations({ enabled });

  const warehousesQuery = useWarehouses({
    enabled:
      enabled &&
      hasPermission(INVENTORY_PERMISSIONS.warehousesRead),
  });

  const balancesQuery = useInventoryLocationStockBalances(
    options.itemId ?? null,
    enabled && needsBalances,
  );

  const locationOptions = useMemo(() => {
    const warehouseById = new Map(
      (warehousesQuery.data ?? []).map((warehouse) => [
        warehouse.id,
        warehouse,
      ]),
    );

    const balanceByLocation = new Map(
      (balancesQuery.data ?? []).map((balance) => [
        balance.storageLocationId,
        balance.quantityOnHand,
      ]),
    );

    return (locationsQuery.data ?? [])
      .filter((location) => location.isActive)
      .filter(
        (location) =>
          location.id !== options.excludeLocationId,
      )
      .filter((location) => {
        if (options.requireStock) {
          return (balanceByLocation.get(location.id) ?? 0) > 0;
        }

        if (options.requireBalance) {
          return balanceByLocation.has(location.id);
        }

        return true;
      })
      .map<StockLocationOption>((location) => {
        const warehouse = warehouseById.get(location.warehouseId);
        const quantity = balanceByLocation.has(location.id)
          ? (balanceByLocation.get(location.id) as number)
          : null;

        const prefix = warehouse ? `${warehouse.code} / ` : "";
        const suffix =
          quantity === null
            ? ""
            : ` (${formatInventoryQuantity(quantity)} on hand)`;

        return {
          id: location.id,
          label: `${prefix}${location.code} — ${location.name}${suffix}`,
          quantityOnHand: quantity,
        };
      });
  }, [
    balancesQuery.data,
    locationsQuery.data,
    options.excludeLocationId,
    options.requireBalance,
    options.requireStock,
    warehousesQuery.data,
  ]);

  return {
    options: locationOptions,
    locations: locationsQuery.data ?? [],
    isPending:
      locationsQuery.isPending ||
      (needsBalances && balancesQuery.isPending),
    isError:
      locationsQuery.isError ||
      (needsBalances && balancesQuery.isError),
    error: locationsQuery.error ?? balancesQuery.error,
    refetch: () => {
      void locationsQuery.refetch();

      if (needsBalances) {
        void balancesQuery.refetch();
      }
    },
  };
}
