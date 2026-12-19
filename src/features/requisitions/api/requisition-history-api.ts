import { apiRequest } from "@/services/api-client";
import type { HistoryFilters, RequisitionHistoryDetail, RequisitionHistoryResponse } from "@/features/requisitions/types/requisition-history";

function historyQuery(filters: HistoryFilters) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value !== "") query.set(key, String(value));
  return query.toString();
}
export function getRequisitionHistory(filters: HistoryFilters) {
  return apiRequest<RequisitionHistoryResponse>(`/api/requisitions/history?${historyQuery(filters)}`);
}
export function getRequisitionHistoryDetail(id: string, filters: HistoryFilters) {
  return apiRequest<RequisitionHistoryDetail>(`/api/requisitions/history/${encodeURIComponent(id)}?${historyQuery(filters)}`);
}
