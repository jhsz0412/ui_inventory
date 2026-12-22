import { useMutation, useQuery } from "@tanstack/react-query";
import {
  getInventoryLocationStockBalances,
  getInventoryStockBalance,
  getInventoryStockByBarcode,
  getInventoryStockCard,
  getInventoryStockSummaries,
  getInventoryStockTransactions,
  type InventoryStockCardParams,
} from "@/features/inventory/api/inventory-api";
import type { InventoryStockStatus } from "@/features/inventory/types/inventory-stock";

export const inventoryStockQueryKey = ["inventory", "stock"] as const;

export const inventoryStockCardQueryKey = [
  "inventory",
  "stock-card",
] as const;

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

export function useLookupInventoryStockByBarcode() {
  return useMutation({
    mutationFn: (barcode: string) => getInventoryStockByBarcode(barcode),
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

export function useInventoryLocationStockBalances(
  itemId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: [...inventoryStockQueryKey, "locations", itemId],
    queryFn: () =>
      getInventoryLocationStockBalances(itemId as string),
    enabled: Boolean(itemId) && enabled,
    staleTime: 0,
  });
}

type UseInventoryStockCardOptions = InventoryStockCardParams & {
  enabled?: boolean;
};

export function useInventoryStockCard(
  options: UseInventoryStockCardOptions,
) {
  const { enabled = true, ...params } = options;

  return useQuery({
    queryKey: [
      ...inventoryStockCardQueryKey,
      params.inventoryItemId ?? null,
      params.stockNumber ?? null,
      params.startDate ?? null,
      params.endDate ?? null,
      params.page ?? 1,
      params.pageSize ?? 20,
    ],
    queryFn: () => getInventoryStockCard(params),
    enabled:
      enabled && Boolean(params.inventoryItemId || params.stockNumber),
    staleTime: 0,
  });
}
