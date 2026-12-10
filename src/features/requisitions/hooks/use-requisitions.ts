import { useQuery } from "@tanstack/react-query";

import {
  getRequisition,
  getRequisitions,
} from "@/features/requisitions/api/requisition-api";

export const requisitionsQueryKey = ["requisitions"] as const;

export function useRequisitions() {
  return useQuery({
    queryKey: requisitionsQueryKey,
    queryFn: getRequisitions,
    staleTime: 30_000,
  });
}

export function useRequisition(id: string | null) {
  return useQuery({
    queryKey: [...requisitionsQueryKey, id],
    queryFn: () => getRequisition(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}
