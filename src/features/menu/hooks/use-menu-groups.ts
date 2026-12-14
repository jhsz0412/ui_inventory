import {
  groupsQueryKey,
  useGroups,
} from "@/features/organization/groups/hooks/use-groups";

/**
 * Menu group assignment reuses the Organization group query so both features
 * read and invalidate the same cache entry.
 */
export const menuGroupsQueryKey = groupsQueryKey;

export function useMenuGroups() {
  return useGroups();
}
