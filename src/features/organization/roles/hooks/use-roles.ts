import { useQuery } from "@tanstack/react-query";

import { getRole, getRoles } from "@/features/organization/roles/api/role-api";

export const rolesQueryKey = ["organization", "roles"] as const;

export function useRoles() {
  return useQuery({
    queryKey: rolesQueryKey,
    queryFn: getRoles,
    staleTime: 5 * 60 * 1000,
  });
}

export function useRole(id: string | null) {
  return useQuery({
    queryKey: [...rolesQueryKey, id],
    queryFn: () => getRole(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}
