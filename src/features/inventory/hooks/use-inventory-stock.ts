import { useQuery } from "@tanstack/react-query";
import {
  getInventoryStockBalance,
  getInventoryStockSummaries,
  getInventoryStockTransactions,
} from "@/features/inventory/api/inventory-api";
import type { InventoryStockStatus } from "@/features/inventory/types/inventory-stock";

export const inventoryStockQueryKey = ["inventory", "stock"] as const;

type UseInventoryStockSummariesOptions = {
  inventoryItemId?: string;
  status?: InventoryStockStatus;
  enabled?: boolean;
};

export function useInventoryStockSummaries(
  options: UseInventoryStockSummariesOptions = {},
) {
  return useQuery({
    queryKey: [
      ...inventoryStockQueryKey,
      "summaries",
      options.inventoryItemId ?? "all",
      options.status ?? "all",
    ],
    queryFn: () =>
      getInventoryStockSummaries({
        inventoryItemId: options.inventoryItemId,
        status: options.status,
      }),
    enabled: options.enabled ?? true,
  });
}

export function useInventoryStockBalance(itemId: string | null) {
  return useQuery({
    queryKey: [...inventoryStockQueryKey, "balance", itemId],
    queryFn: () => getInventoryStockBalance(itemId as string),
    enabled: Boolean(itemId),
    staleTime: 0,
  });
}

export function useInventoryStockTransactions(
  itemId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: [...inventoryStockQueryKey, "transactions", itemId],
    queryFn: () => getInventoryStockTransactions(itemId as string),
    enabled: Boolean(itemId) && enabled,
    staleTime: 0,
  });
}
