import { apiRequest } from "@/services/api-client";
import type { RequisitionListFilters, RequisitionListResponse } from "@/features/requisitions/types/requisition-list";

export function getRequisitionList(filters: RequisitionListFilters) {
  const query = new URLSearchParams({ paged: "true" });
  for (const [key, value] of Object.entries(filters)) {
    if (value !== "") query.set(key, String(value));
  }
  return apiRequest<RequisitionListResponse>(`/api/requisitions?${query}`);
}
