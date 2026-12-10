import { useQuery } from "@tanstack/react-query";

import {
  getUserRoles,
  getUsersForRole,
} from "@/features/organization/users/api/user-role-api";

export function userRolesQueryKey(userId: string) {
  return ["organization", "users", userId, "roles"] as const;
}

export function roleUsersQueryKey(roleId: string) {
  return ["organization", "roles", roleId, "users"] as const;
}

export function useUserRoles(userId: string | null) {
  return useQuery({
    queryKey: userRolesQueryKey(userId ?? ""),
    queryFn: () => getUserRoles(userId as string),
    enabled: Boolean(userId),
    staleTime: 0,
  });
}

export function useRoleUsers(roleId: string | null) {
  return useQuery({
    queryKey: roleUsersQueryKey(roleId ?? ""),
    queryFn: () => getUsersForRole(roleId as string),
    enabled: Boolean(roleId),
    staleTime: 0,
  });
}
