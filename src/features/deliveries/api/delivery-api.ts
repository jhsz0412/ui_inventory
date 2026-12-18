import { apiRequest } from "@/services/api-client";
import type {
  CreateDeliveryRequest,
  Delivery,
  DeliveryIssuanceAvailability,
  DeliveryIssuanceOption,
  DeliveryPreparationRequest,
} from "@/features/deliveries/types/delivery";

export function getDeliveryOperationalAccess() {
  return apiRequest<void>("/api/deliveries/operational-access");
}

export function getEligibleIssuances() {
  return apiRequest<DeliveryIssuanceOption[]>("/api/deliveries/eligible-issuances");
}

export function getIssuanceAvailability(id: string) {
  return apiRequest<DeliveryIssuanceAvailability>(`/api/deliveries/eligible-issuances/${id}`);
}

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

export function saveDeliveryPreparation(id: string, request: DeliveryPreparationRequest) {
  return apiRequest<Delivery>(`/api/deliveries/${id}/preparation`, {
    method: "PATCH",
    body: request,
  });
}

export function dispatchDelivery(id: string) {
  return apiRequest<Delivery>(`/api/deliveries/${id}/dispatch`, {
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
