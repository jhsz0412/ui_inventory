import { apiRequest } from "@/services/api-client";
import type { Permission } from "@/features/organization/permissions/types/permission";

export type CreatePermissionRequest = {
  code: string;
  name: string;
  description: string | null;
};

export type UpdatePermissionRequest = CreatePermissionRequest;

export function getPermissions() {
  return apiRequest<Permission[]>("/api/identity/permissions");
}

export function getPermission(id: string) {
  return apiRequest<Permission>(`/api/identity/permissions/${id}`);
}

export function createPermission(request: CreatePermissionRequest) {
  return apiRequest<Permission>("/api/identity/permissions", {
    method: "POST",
    body: request,
  });
}

export function updatePermission(
  id: string,
  request: UpdatePermissionRequest,
) {
  return apiRequest<Permission>(`/api/identity/permissions/${id}`, {
    method: "PUT",
    body: request,
  });
}

export function deletePermission(id: string) {
  return apiRequest<void>(`/api/identity/permissions/${id}`, {
    method: "DELETE",
  });
}
