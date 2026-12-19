import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getRequisitionHistory, getRequisitionHistoryDetail } from "@/features/requisitions/api/requisition-history-api";
import { requisitionsQueryKey } from "@/features/requisitions/hooks/use-requisitions";
import type { HistoryFilters, RequisitionHistoryDetail } from "@/features/requisitions/types/requisition-history";

export function useRequisitionHistory(filters: HistoryFilters, id?: string) {
  return useQuery({
    queryKey: [...requisitionsQueryKey, "history", id ?? "all", filters],
    queryFn: async (): Promise<{ history: RequisitionHistoryDetail["history"]; requisition: RequisitionHistoryDetail["requisition"] | null }> =>
      id ? getRequisitionHistoryDetail(id, filters) : { history: await getRequisitionHistory(filters), requisition: null },
    placeholderData: id ? undefined : keepPreviousData, staleTime: 30_000,
  });
}
