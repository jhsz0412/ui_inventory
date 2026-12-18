import { useQuery } from "@tanstack/react-query";

import {
  getFulfillment,
  getFulfillmentAvailability,
  getFulfillmentByRequisition,
  getFulfillmentDashboard,
  getFulfillmentPackingDocument,
  getFulfillmentPickingDocument,
  getFulfillmentQueue,
  getFulfillmentStorageLocations,
  getFulfillmentWarehouses,
} from "@/features/fulfillment/api/fulfillment-api";

export const fulfillmentQueryKey = ["fulfillment"] as const;

export function useFulfillmentDashboard(enabled = true) {
  return useQuery({
    queryKey: [...fulfillmentQueryKey, "dashboard"],
    queryFn: getFulfillmentDashboard,
    enabled,
    staleTime: 0,
  });
}

export function useFulfillmentQueue(enabled = true) {
  return useQuery({
    queryKey: [...fulfillmentQueryKey, "queue"],
    queryFn: getFulfillmentQueue,
    enabled,
    staleTime: 0,
  });
}

export function useFulfillment(id: string | null, enabled = true) {
  return useQuery({
    queryKey: [...fulfillmentQueryKey, "detail", id ?? "none"],
    queryFn: () => getFulfillment(id as string),
    enabled: Boolean(id) && enabled,
    staleTime: 0,
  });
}

export function useFulfillmentByRequisition(
  requisitionId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: [...fulfillmentQueryKey, "requisition", requisitionId ?? "none"],
    queryFn: () => getFulfillmentByRequisition(requisitionId as string),
    enabled: Boolean(requisitionId) && enabled,
    staleTime: 0,
  });
}

export function useFulfillmentWarehouses(enabled = true) {
  return useQuery({
    queryKey: [...fulfillmentQueryKey, "warehouses"],
    queryFn: getFulfillmentWarehouses,
    enabled,
    staleTime: 0,
  });
}

export function useFulfillmentStorageLocations(
  warehouseId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: [...fulfillmentQueryKey, "locations", warehouseId ?? "none"],
    queryFn: () => getFulfillmentStorageLocations(warehouseId as string),
    enabled: Boolean(warehouseId) && enabled,
    staleTime: 0,
  });
}

export function useFulfillmentAvailability(
  inventoryItemId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: [
      ...fulfillmentQueryKey,
      "availability",
      inventoryItemId ?? "none",
    ],
    queryFn: () => getFulfillmentAvailability(inventoryItemId as string),
    enabled: Boolean(inventoryItemId) && enabled,
    staleTime: 0,
  });
}

export function useFulfillmentPickingDocument(
  fulfillmentId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: [
      ...fulfillmentQueryKey,
      "document",
      "picking",
      fulfillmentId ?? "none",
    ],
    queryFn: () => getFulfillmentPickingDocument(fulfillmentId as string),
    enabled: Boolean(fulfillmentId) && enabled,
    staleTime: 0,
  });
}

export function useFulfillmentPackingDocument(
  fulfillmentId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: [
      ...fulfillmentQueryKey,
      "document",
      "packing",
      fulfillmentId ?? "none",
    ],
    queryFn: () => getFulfillmentPackingDocument(fulfillmentId as string),
    enabled: Boolean(fulfillmentId) && enabled,
    staleTime: 0,
  });
}
