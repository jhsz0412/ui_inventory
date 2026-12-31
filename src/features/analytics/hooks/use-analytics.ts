import { useQuery } from "@tanstack/react-query";

import {
  getAnalyticsSummary,
  getDeliveryAnalytics,
  getFulfillmentAnalytics,
  getInventoryAnalytics,
  getPpmpAnalytics,
  getRequisitionAnalytics,
} from "@/features/analytics/api/analytics-api";
import type { AnalyticsFilters } from "@/features/analytics/types/analytics";

export const analyticsQueryKeys = {
  all: ["analytics"] as const,
  summary: (filters: AnalyticsFilters) =>
    ["analytics", "summary", filters] as const,
  inventory: (filters: AnalyticsFilters) =>
    ["analytics", "inventory", filters] as const,
  requisitions: (filters: AnalyticsFilters) =>
    ["analytics", "requisitions", filters] as const,
  fulfillment: (filters: AnalyticsFilters) =>
    ["analytics", "fulfillment", filters] as const,
  delivery: (filters: AnalyticsFilters) =>
    ["analytics", "delivery", filters] as const,
  ppmp: (filters: AnalyticsFilters) =>
    ["analytics", "ppmp", filters] as const,
};

const staleTime = 60_000;

export function useAnalyticsSummary(
  filters: AnalyticsFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: analyticsQueryKeys.summary(filters),
    queryFn: () => getAnalyticsSummary(filters),
    enabled,
    staleTime,
  });
}

export function useInventoryAnalytics(
  filters: AnalyticsFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: analyticsQueryKeys.inventory(filters),
    queryFn: () => getInventoryAnalytics(filters),
    enabled,
    staleTime,
  });
}

export function useRequisitionAnalytics(
  filters: AnalyticsFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: analyticsQueryKeys.requisitions(filters),
    queryFn: () => getRequisitionAnalytics(filters),
    enabled,
    staleTime,
  });
}

export function useFulfillmentAnalytics(
  filters: AnalyticsFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: analyticsQueryKeys.fulfillment(filters),
    queryFn: () => getFulfillmentAnalytics(filters),
    enabled,
    staleTime,
  });
}

export function useDeliveryAnalytics(
  filters: AnalyticsFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: analyticsQueryKeys.delivery(filters),
    queryFn: () => getDeliveryAnalytics(filters),
    enabled,
    staleTime,
  });
}

export function usePpmpAnalytics(
  filters: AnalyticsFilters,
  enabled = true,
) {
  return useQuery({
    queryKey: analyticsQueryKeys.ppmp(filters),
    queryFn: () => getPpmpAnalytics(filters),
    enabled,
    staleTime,
  });
}
