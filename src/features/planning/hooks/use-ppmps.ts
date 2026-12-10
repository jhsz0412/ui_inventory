import { useQuery } from "@tanstack/react-query";

import {
  getPpmp,
  getPpmps,
  getPpmpUtilization,
  type PpmpFilter,
} from "@/features/planning/api/ppmp-api";

export const ppmpsQueryKey = ["planning", "ppmps"] as const;

export function usePpmps(filter: PpmpFilter) {
  return useQuery({
    queryKey: [...ppmpsQueryKey, filter],
    queryFn: () => getPpmps(filter),
    staleTime: 30_000,
  });
}

export function usePpmp(id: string | null) {
  return useQuery({
    queryKey: [...ppmpsQueryKey, id],
    queryFn: () => getPpmp(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}

export function usePpmpUtilization(id: string | null, enabled = true) {
  return useQuery({
    queryKey: [...ppmpsQueryKey, id, "utilization"],
    queryFn: () => getPpmpUtilization(id as string),
    enabled: Boolean(id) && enabled,
    staleTime: 15_000,
  });
}
