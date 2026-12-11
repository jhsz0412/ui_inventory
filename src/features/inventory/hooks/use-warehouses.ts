import { useQuery } from "@tanstack/react-query";
import {
  getWarehouse,
  getWarehouses,
} from "@/features/inventory/api/inventory-api";

export const warehousesQueryKey = ["inventory", "warehouses"] as const;

type UseWarehousesOptions = {
  enabled?: boolean;
};

export function useWarehouses(options: UseWarehousesOptions = {}) {
  return useQuery({
    queryKey: warehousesQueryKey,
    queryFn: getWarehouses,
    enabled: options.enabled ?? true,
  });
}

export function useWarehouse(id: string | null) {
  return useQuery({
    queryKey: [...warehousesQueryKey, id],
    queryFn: () => getWarehouse(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}
