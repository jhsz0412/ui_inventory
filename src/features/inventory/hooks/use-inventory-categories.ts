import { useQuery } from "@tanstack/react-query";
import {
  getInventoryCategories,
  getInventoryCategory,
} from "@/features/inventory/api/inventory-api";

export const inventoryCategoriesQueryKey = [
  "inventory",
  "categories",
] as const;

type UseInventoryCategoriesOptions = {
  enabled?: boolean;
};

export function useInventoryCategories(
  options: UseInventoryCategoriesOptions = {},
) {
  return useQuery({
    queryKey: inventoryCategoriesQueryKey,
    queryFn: getInventoryCategories,
    enabled: options.enabled ?? true,
  });
}

export function useInventoryCategory(id: string | null) {
  return useQuery({
    queryKey: [...inventoryCategoriesQueryKey, id],
    queryFn: () => getInventoryCategory(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}
