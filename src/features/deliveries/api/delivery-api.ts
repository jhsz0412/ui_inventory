import { apiRequest } from "@/services/api-client";
import type {
  CreateDeliveryRequest,
  Delivery,
} from "@/features/deliveries/types/delivery";

export function getDeliveries() {
  return apiRequest<Delivery[]>("/api/deliveries");
}

export function getDelivery(id: string) {
  return apiRequest<Delivery>(`/api/deliveries/${id}`);
}

export function createDelivery(request: CreateDeliveryRequest) {
  return apiRequest<Delivery>("/api/deliveries", {
    method: "POST",
    body: request,
  });
}

export function markDeliveryReadyForDispatch(id: string) {
  return apiRequest<Delivery>(`/api/deliveries/${id}/ready-for-dispatch`, {
    method: "PATCH",
  });
}

/**
 * Dispatching deducts stock at the prepared storage locations and marks the
 * requisition fulfilled. The backend takes the dispatching employee from the
 * `dispatchedByEmployeeId` query parameter, not from the token.
 */
export function dispatchDelivery(id: string, dispatchedByEmployeeId: string) {
  const query = new URLSearchParams({ dispatchedByEmployeeId });

  return apiRequest<Delivery>(`/api/deliveries/${id}/dispatch?${query}`, {
    method: "PATCH",
  });
}

/** Cancelling returns 204 No Content. A dispatched delivery cannot be cancelled. */
export function cancelDelivery(id: string, remarks: string | null) {
  const query = new URLSearchParams();

  if (remarks) {
    query.set("remarks", remarks);
  }

  const suffix = query.toString() ? `?${query}` : "";

  return apiRequest<void>(`/api/deliveries/${id}/cancel${suffix}`, {
    method: "PATCH",
  });
}
