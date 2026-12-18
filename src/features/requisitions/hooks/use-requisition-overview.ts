import { useQuery } from "@tanstack/react-query";
import { getRequisitionOverview } from "@/features/requisitions/api/requisition-overview-api";
import { requisitionsQueryKey } from "@/features/requisitions/hooks/use-requisitions";

export function useRequisitionOverview() {
  return useQuery({
    queryKey: [...requisitionsQueryKey, "overview"],
    queryFn: getRequisitionOverview,
    staleTime: 30_000,
  });
}
