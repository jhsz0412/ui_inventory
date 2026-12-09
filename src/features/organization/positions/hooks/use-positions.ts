import { useQuery } from "@tanstack/react-query";

import {
  getPosition,
  getPositions,
} from "@/features/organization/positions/api/position-api";

export const positionsQueryKey = ["organization", "positions"] as const;

export function usePositions() {
  return useQuery({
    queryKey: positionsQueryKey,
    queryFn: getPositions,
    staleTime: 5 * 60 * 1000,
  });
}

export function usePosition(id: string | null) {
  return useQuery({
    queryKey: [...positionsQueryKey, id],
    queryFn: () => getPosition(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}
