import { useQuery } from "@tanstack/react-query";

import { getUser, getUsers } from "@/features/organization/users/api/user-api";

export const usersQueryKey = ["organization", "users"] as const;

export function useUsers() {
  return useQuery({
    queryKey: usersQueryKey,
    queryFn: getUsers,
    staleTime: 5 * 60 * 1000,
  });
}

export function useUser(id: string | null) {
  return useQuery({
    queryKey: [...usersQueryKey, id],
    queryFn: () => getUser(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}
