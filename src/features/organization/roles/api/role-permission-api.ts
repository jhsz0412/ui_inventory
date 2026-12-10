import { apiRequest } from "@/services/api-client";
import type { Permission } from "@/features/organization/permissions/types/permission";
import type { Role } from "@/features/organization/roles/types/role";

export type RolePermissionIdsRequest = {
  permissionIds: string[];
};

export function getRolePermissions(roleId: string) {
  return apiRequest<Permission[]>(
    `/api/identity/roles/${roleId}/permissions`,
  );
}

export function replaceRolePermissions(
  roleId: string,
  permissionIds: string[],
) {
  return apiRequest<Permission[]>(
    `/api/identity/roles/${roleId}/permissions`,
    {
      method: "PUT",
      body: { permissionIds } satisfies RolePermissionIdsRequest,
    },
  );
}

export function assignPermissionsToRole(
  roleId: string,
  permissionIds: string[],
) {
  return apiRequest<Permission[]>(
    `/api/identity/roles/${roleId}/permissions`,
    {
      method: "POST",
      body: { permissionIds } satisfies RolePermissionIdsRequest,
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

export function removeAllPermissionsFromRole(roleId: string) {
  return apiRequest<Permission[]>(
    `/api/identity/roles/${roleId}/permissions`,
    {
      method: "DELETE",
    },
  );
}

export function getRolesForPermission(permissionId: string) {
  return apiRequest<Role[]>(
    `/api/identity/permissions/${permissionId}/roles`,
  );
}
