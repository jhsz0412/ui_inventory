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
};

export function getMenuItems() {
  return apiRequest<MenuItem[]>("/api/menu-items");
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

export function deleteMenuItem(id: string) {
  return apiRequest<void>(`/api/menu-items/${id}`, {
    method: "DELETE",
  });
}

//Group Menu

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
