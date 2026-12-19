import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getRequisitionTracking, getRequisitionTrackingDetail } from "@/features/requisitions/api/requisition-tracking-api";
import { requisitionsQueryKey } from "@/features/requisitions/hooks/use-requisitions";
import type { TrackingFilters } from "@/features/requisitions/types/requisition-tracking";

export function useRequisitionTracking(filters: TrackingFilters) {
  return useQuery({
    queryKey: [...requisitionsQueryKey, "tracking", filters],
    queryFn: () => getRequisitionTracking(filters), placeholderData: keepPreviousData, staleTime: 30_000,
  });
}

export function useRequisitionTrackingDetail(id: string | undefined) {
  return useQuery({
    queryKey: [...requisitionsQueryKey, "tracking-detail", id],
    queryFn: () => getRequisitionTrackingDetail(id!), enabled: Boolean(id), staleTime: 0,
  });
}
