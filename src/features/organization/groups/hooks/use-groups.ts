import { useQuery } from "@tanstack/react-query";

import {
  getGroup,
  getGroups,
} from "@/features/organization/groups/api/group-api";

export const groupsQueryKey = ["organization", "groups"] as const;

export function useGroups() {
  return useQuery({
    queryKey: groupsQueryKey,
    queryFn: getGroups,
    staleTime: 5 * 60 * 1000,
  });
}

export function useGroup(id: string | null) {
  return useQuery({
    queryKey: [...groupsQueryKey, id],
    queryFn: () => getGroup(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}
