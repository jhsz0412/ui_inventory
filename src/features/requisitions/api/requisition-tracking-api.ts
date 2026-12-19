import { apiRequest } from "@/services/api-client";
import type { RequisitionTrackingDetail, RequisitionTrackingResponse, TrackingFilters } from "@/features/requisitions/types/requisition-tracking";

export function getRequisitionTracking(filters: TrackingFilters) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== "") query.set(key, String(value));
  }
  return apiRequest<RequisitionTrackingResponse>(`/api/requisitions/tracking?${query}`);
}

export function getRequisitionTrackingDetail(id: string) {
  return apiRequest<RequisitionTrackingDetail>(`/api/requisitions/tracking/${encodeURIComponent(id)}`);
}
