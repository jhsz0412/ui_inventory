import { useQuery } from "@tanstack/react-query";

import {
  getRolePermissions,
  getRolesForPermission,
} from "@/features/organization/roles/api/role-permission-api";

export function rolePermissionsQueryKey(roleId: string) {
  return ["organization", "roles", roleId, "permissions"] as const;
}

export function permissionRolesQueryKey(permissionId: string) {
  return ["organization", "permissions", permissionId, "roles"] as const;
}

export function useRolePermissions(roleId: string | null) {
  return useQuery({
    queryKey: rolePermissionsQueryKey(roleId ?? ""),
    queryFn: () => getRolePermissions(roleId as string),
    enabled: Boolean(roleId),
    staleTime: 0,
  });
}

export function usePermissionRoles(permissionId: string | null) {
  return useQuery({
    queryKey: permissionRolesQueryKey(permissionId ?? ""),
    queryFn: () => getRolesForPermission(permissionId as string),
    enabled: Boolean(permissionId),
    staleTime: 0,
  });
}
