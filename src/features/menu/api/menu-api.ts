import { apiRequest } from "@/services/api-client";
import type { MenuItem } from "@/features/menu/types/menu-item";
import type { MenuGroup } from "@/features/menu/types/menu-group";

export type CreateMenuItemRequest = {
  name: string;
  label: string;
  groupId: string;
  route: string | null;
  icon: string | null;
  parentMenuItemId: string | null;
  sortOrder: number;
};

export type UpdateMenuItemRequest = {
  name: string;
  label: string;
  route: string | null;
  icon: string | null;
  parentMenuItemId: string | null;
  sortOrder: number;
  isActive: boolean;
};

/**
 * Employee-visible menus used to build the sidebar.
 */
export function getMenuItems() {
  return apiRequest<MenuItem[]>("/api/menu-items");
}

/**
 * Complete administrative catalog, including inactive menu items.
 */
export function getMenuCatalog() {
  return apiRequest<MenuItem[]>("/api/menu-items/catalog");
}

export function getMenuItemById(id: string) {
  return apiRequest<MenuItem>(`/api/menu-items/${id}`);
}

export function createMenuItem(request: CreateMenuItemRequest) {
  return apiRequest<MenuItem>("/api/menu-items", {
    method: "POST",
    body: request,
  });
}

export function updateMenuItem(id: string, request: UpdateMenuItemRequest) {
  return apiRequest<MenuItem>(`/api/menu-items/${id}`, {
    method: "PUT",
    body: request,
  });
}

/**
 * Deactivates a menu item. The DELETE endpoint is a soft deactivate:
 * the record remains in the database and can be reactivated by editing it.
 */
export function deactivateMenuItem(id: string) {
  return apiRequest<void>(`/api/menu-items/${id}`, {
    method: "DELETE",
  });
}

// Group menu assignments.

export function getMenuGroups() {
  return apiRequest<MenuGroup[]>("/api/groups");
}

export function getAssignedMenuItems(groupId: string) {
  return apiRequest<MenuItem[]>(`/api/menu-items/groups/${groupId}`);
}

export function assignMenuToGroup(groupId: string, menuItemId: string) {
  return apiRequest<void>(`/api/menu-items/groups/${groupId}/${menuItemId}`, {
    method: "POST",
  });
}

export function removeMenuFromGroup(groupId: string, menuItemId: string) {
  return apiRequest<void>(`/api/menu-items/groups/${groupId}/${menuItemId}`, {
    method: "DELETE",
  });
}
