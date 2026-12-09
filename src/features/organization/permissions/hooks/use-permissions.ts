import { useQuery } from "@tanstack/react-query";

import {
  getPermission,
  getPermissions,
} from "@/features/organization/permissions/api/permission-api";

export const permissionsQueryKey = ["organization", "permissions"] as const;

export function usePermissions() {
  return useQuery({
    queryKey: permissionsQueryKey,
    queryFn: getPermissions,
    staleTime: 5 * 60 * 1000,
  });
}

export function usePermission(id: string | null) {
  return useQuery({
    queryKey: [...permissionsQueryKey, id],
    queryFn: () => getPermission(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}
