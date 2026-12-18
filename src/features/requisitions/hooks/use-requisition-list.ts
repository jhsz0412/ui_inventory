import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getRequisitionList } from "@/features/requisitions/api/requisition-list-api";
import { requisitionsQueryKey } from "@/features/requisitions/hooks/use-requisitions";
import type { RequisitionListFilters } from "@/features/requisitions/types/requisition-list";

export function useRequisitionList(filters: RequisitionListFilters) {
  return useQuery({
    queryKey: [...requisitionsQueryKey, "list", filters],
    queryFn: () => getRequisitionList(filters),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}
