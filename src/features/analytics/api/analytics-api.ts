import { apiRequest } from "@/services/api-client";
import type {
  AnalyticsFilters,
  AnalyticsSummary,
  DeliveryAnalytics,
  FulfillmentAnalytics,
  InventoryAnalytics,
  PpmpAnalytics,
  RequisitionAnalytics,
} from "@/features/analytics/types/analytics";

export function buildAnalyticsQuery(filters: AnalyticsFilters): string {
  const params = new URLSearchParams();

  if (filters.fromUtc) params.set("fromUtc", filters.fromUtc);
  if (filters.toUtc) params.set("toUtc", filters.toUtc);
  if (filters.fiscalYearId) params.set("fiscalYearId", filters.fiscalYearId);
  if (filters.departmentId) params.set("departmentId", filters.departmentId);
  if (filters.categoryId) params.set("categoryId", filters.categoryId);
  if (filters.warehouseId) params.set("warehouseId", filters.warehouseId);

  const query = params.toString();
  return query ? `?${query}` : "";
}

export function getAnalyticsSummary(filters: AnalyticsFilters) {
  return apiRequest<AnalyticsSummary>(
    `/api/analytics/summary${buildAnalyticsQuery(filters)}`,
  );
}

export function getInventoryAnalytics(filters: AnalyticsFilters) {
  return apiRequest<InventoryAnalytics>(
    `/api/analytics/inventory${buildAnalyticsQuery(filters)}`,
  );
}

export function getRequisitionAnalytics(filters: AnalyticsFilters) {
  return apiRequest<RequisitionAnalytics>(
    `/api/analytics/requisitions${buildAnalyticsQuery(filters)}`,
  );
}

export function getFulfillmentAnalytics(filters: AnalyticsFilters) {
  return apiRequest<FulfillmentAnalytics>(
    `/api/analytics/fulfillment${buildAnalyticsQuery(filters)}`,
  );
}

export function getDeliveryAnalytics(filters: AnalyticsFilters) {
  return apiRequest<DeliveryAnalytics>(
    `/api/analytics/delivery${buildAnalyticsQuery(filters)}`,
  );
}

export function getPpmpAnalytics(filters: AnalyticsFilters) {
  return apiRequest<PpmpAnalytics>(
    `/api/analytics/ppmp${buildAnalyticsQuery(filters)}`,
  );
}
