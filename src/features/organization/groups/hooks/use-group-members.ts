import { useQuery } from "@tanstack/react-query";

import { getGroupMembers } from "@/features/organization/groups/api/group-member-api";

export function groupMembersQueryKey(groupId: string) {
  return ["organization", "groups", groupId, "members"] as const;
}

export function useGroupMembers(groupId: string | null) {
  return useQuery({
    queryKey: groupMembersQueryKey(groupId ?? ""),
    queryFn: () => getGroupMembers(groupId as string),
    enabled: Boolean(groupId),
    staleTime: 0,
  });
}
