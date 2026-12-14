import { useMemo } from "react";

import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { useInventoryItems } from "@/features/inventory/hooks/use-inventory-items";
import { useStorageLocations } from "@/features/inventory/hooks/use-storage-locations";
import { useWarehouses } from "@/features/inventory/hooks/use-warehouses";
import { INVENTORY_PERMISSIONS } from "@/features/inventory/permissions";

/**
 * Delivery DTOs only carry inventory item and storage location identifiers.
 * The names are resolved from the inventory endpoints when the caller has the
 * matching read permission; otherwise the identifier stays visible so the
 * deliveries page never fails because of a missing inventory permission.
 */
export function useDeliveryLookups() {
  const { hasPermission } = usePermissions();
  const canReadItems = hasPermission(INVENTORY_PERMISSIONS.itemsRead);
  const canReadLocations = hasPermission(
    INVENTORY_PERMISSIONS.storageLocationsRead,
  );
  const canReadWarehouses = hasPermission(
    INVENTORY_PERMISSIONS.warehousesRead,
  );

  const itemsQuery = useInventoryItems({ enabled: canReadItems });
  const locationsQuery = useStorageLocations({ enabled: canReadLocations });
  const warehousesQuery = useWarehouses({ enabled: canReadWarehouses });

  return useMemo(() => {
    const itemsById = new Map(
      (itemsQuery.data ?? []).map((item) => [item.id, item]),
    );
    const locationsById = new Map(
      (locationsQuery.data ?? []).map((location) => [location.id, location]),
    );
    const warehousesById = new Map(
      (warehousesQuery.data ?? []).map((warehouse) => [
        warehouse.id,
        warehouse,
      ]),
    );

    return {
      canReadItems,
      canReadLocations,
      itemLabel(inventoryItemId: string) {
        const item = itemsById.get(inventoryItemId);

        return item ? `${item.itemCode} — ${item.name}` : inventoryItemId;
      },
      locationLabel(storageLocationId: string) {
        const location = locationsById.get(storageLocationId);

        if (!location) {
          return storageLocationId;
        }

        const warehouse = warehousesById.get(location.warehouseId);
        const prefix = warehouse ? `${warehouse.code} / ` : "";

        return `${prefix}${location.code} — ${location.name}`;
      },
    };
  }, [
    canReadItems,
    canReadLocations,
    itemsQuery.data,
    locationsQuery.data,
    warehousesQuery.data,
  ]);
}
