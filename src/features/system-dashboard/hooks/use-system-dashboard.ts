import { useQuery } from "@tanstack/react-query";

import { getSystemDashboard } from "@/features/system-dashboard/api/system-dashboard-api";

export const systemDashboardQueryKey = ["system", "dashboard"] as const;

export function useSystemDashboard() {
  return useQuery({
    queryKey: systemDashboardQueryKey,
    queryFn: getSystemDashboard,
    staleTime: 15_000,
    refetchInterval: 30_000,
    retry: 1,
  });
}
