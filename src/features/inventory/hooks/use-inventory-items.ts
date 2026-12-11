import { useQuery } from "@tanstack/react-query";
import {
  getInventoryItem,
  getInventoryItems,
} from "@/features/inventory/api/inventory-api";

export const inventoryItemsQueryKey = ["inventory", "items"] as const;

type UseInventoryItemsOptions = {
  enabled?: boolean;
};

export function useInventoryItems(options: UseInventoryItemsOptions = {}) {
  return useQuery({
    queryKey: inventoryItemsQueryKey,
    queryFn: getInventoryItems,
    enabled: options.enabled ?? true,
  });
}

export function useInventoryItem(id: string | null) {
  return useQuery({
    queryKey: [...inventoryItemsQueryKey, id],
    queryFn: () => getInventoryItem(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}
