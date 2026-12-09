import { apiRequest } from "@/services/api-client";
import type { Permission } from "@/features/organization/permissions/types/permission";

export function getRolePermissions(roleId: string) {
  return apiRequest<Permission[]>(
    `/api/identity/roles/${roleId}/permissions`,
  );
}

export function assignPermissionToRole(
  roleId: string,
  permissionId: string,
) {
  return apiRequest<Permission[]>(
    `/api/identity/roles/${roleId}/permissions`,
    {
      method: "POST",
      body: { permissionId },
    },
  );
}

export function removePermissionFromRole(
  roleId: string,
  permissionId: string,
) {
  return apiRequest<Permission[]>(
    `/api/identity/roles/${roleId}/permissions/${permissionId}`,
    {
      method: "DELETE",
    },
  );
}
