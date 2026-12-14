import { useQuery } from "@tanstack/react-query";
import {
  getMenuCatalog,
  getMenuItemById,
  getMenuItems,
} from "@/features/menu/api/menu-api";

export const menuItemsQueryKey = ["menu-items"] as const;
export const menuCatalogQueryKey = [
  ...menuItemsQueryKey,
  "catalog",
] as const;

export function assignedMenuItemsQueryKey(groupId: string) {
  return [...menuItemsQueryKey, "assigned-to-group", groupId] as const;
}

/**
 * Menu items visible to the signed-in employee. Used to build navigation.
 * This must keep using GET /api/menu-items, not the administrative catalog.
 */
export function useMenuItems() {
  return useQuery({
    queryKey: menuItemsQueryKey,
    queryFn: getMenuItems,
    select: (items) => items.filter((item) => item.isActive),
  });
}

/**
 * Complete administrative catalog, including inactive menu items.
 */
export function useMenuCatalog() {
  return useQuery({
    queryKey: menuCatalogQueryKey,
    queryFn: getMenuCatalog,
  });
}

export function useMenuItem(id: string | null) {
  return useQuery({
    queryKey: [...menuItemsQueryKey, "detail", id],
    queryFn: () => getMenuItemById(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}
