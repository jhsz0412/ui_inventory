import { useQuery } from "@tanstack/react-query";
import {
  getAllStorageLocations,
  getStorageLocation,
  getStorageLocationsByWarehouse,
} from "@/features/inventory/api/inventory-api";

export const storageLocationsQueryKey = [
  "inventory",
  "storage-locations",
] as const;

type UseStorageLocationsOptions = {
  warehouseId?: string;
  enabled?: boolean;
};

export function useStorageLocations(
  options: UseStorageLocationsOptions = {},
) {
  return useQuery({
    queryKey: [
      ...storageLocationsQueryKey,
      options.warehouseId ?? "all",
    ],
    queryFn: () =>
      options.warehouseId
        ? getStorageLocationsByWarehouse(options.warehouseId)
        : getAllStorageLocations(),
    enabled: options.enabled ?? true,
  });
}

export function useStorageLocation(id: string | null) {
  return useQuery({
    queryKey: [...storageLocationsQueryKey, "detail", id],
    queryFn: () => getStorageLocation(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}
