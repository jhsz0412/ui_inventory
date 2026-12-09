import { useQuery } from "@tanstack/react-query";

import { getMenuGroups } from "@/features/menu/api/menu-api";

export const menuGroupsQueryKey = ["menu-groups"] as const;

export function useMenuGroups() {
  return useQuery({
    queryKey: menuGroupsQueryKey,
    queryFn: getMenuGroups,
    staleTime: 5 * 60 * 1000,
  });
}
