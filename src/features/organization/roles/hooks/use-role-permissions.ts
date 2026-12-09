import { useQuery } from "@tanstack/react-query";

import { getRolePermissions } from "@/features/organization/roles/api/role-permission-api";

export function rolePermissionsQueryKey(roleId: string) {
  return ["organization", "roles", roleId, "permissions"] as const;
}

export function useRolePermissions(roleId: string | null) {
  return useQuery({
    queryKey: rolePermissionsQueryKey(roleId ?? ""),
    queryFn: () => getRolePermissions(roleId as string),
    enabled: Boolean(roleId),
    staleTime: 0,
  });
}
