import { apiRequest } from "@/services/api-client";
import type {
  FulfillmentAvailability,
  FulfillmentDashboard,
  FulfillmentDetails,
  FulfillmentEvent,
  FulfillmentQueueItem,
  FulfillmentStorageLocation,
  FulfillmentWarehouse,
  IssueFulfillmentRequest,
  PrepareFulfillmentItemRequest,
  ReceiveFulfillmentRequest,
} from "@/features/fulfillment/types/fulfillment";

const base = "/api/fulfillment";

export function getFulfillmentDashboard() {
  return apiRequest<FulfillmentDashboard>(`${base}/dashboard`);
}

export function getFulfillmentQueue() {
  return apiRequest<FulfillmentQueueItem[]>(`${base}/queue`);
}

export function getFulfillment(id: string) {
  return apiRequest<FulfillmentDetails>(`${base}/${id}`);
}

export function getFulfillmentByRequisition(requisitionId: string) {
  return apiRequest<FulfillmentDetails>(
    `${base}/by-requisition/${requisitionId}`,
  );
}

export function getFulfillmentHistory(id: string) {
  return apiRequest<FulfillmentEvent[]>(`${base}/${id}/history`);
}

export function acceptFulfillment(requisitionId: string) {
  return apiRequest<FulfillmentDetails>(
    `${base}/requisitions/${requisitionId}/accept`,
    { method: "POST" },
  );
}

export function prepareFulfillmentItem(
  fulfillmentId: string,
  requisitionItemId: string,
  request: PrepareFulfillmentItemRequest,
) {
  return apiRequest<FulfillmentDetails>(
    `${base}/${fulfillmentId}/items/${requisitionItemId}/preparation`,
    { method: "PUT", body: request },
  );
}

export function verifyFulfillment(fulfillmentId: string, remarks?: string) {
  return apiRequest<FulfillmentDetails>(`${base}/${fulfillmentId}/verify`, {
    method: "POST",
    body: { remarks: remarks ?? null },
  });
}

export function issueFulfillment(
  fulfillmentId: string,
  request: IssueFulfillmentRequest,
) {
  return apiRequest<FulfillmentDetails>(`${base}/${fulfillmentId}/issue`, {
    method: "POST",
    body: request,
  });
}

export function receiveFulfillment(
  fulfillmentId: string,
  request: ReceiveFulfillmentRequest,
) {
  return apiRequest<FulfillmentDetails>(`${base}/${fulfillmentId}/receive`, {
    method: "POST",
    body: request,
  });
}

export function holdFulfillment(fulfillmentId: string, reason: string) {
  return apiRequest<FulfillmentDetails>(`${base}/${fulfillmentId}/hold`, {
    method: "POST",
    body: { reason },
  });
}

export function resumeFulfillment(fulfillmentId: string) {
  return apiRequest<FulfillmentDetails>(`${base}/${fulfillmentId}/resume`, {
    method: "POST",
  });
}

export function cancelFulfillment(fulfillmentId: string, reason: string) {
  return apiRequest<FulfillmentDetails>(`${base}/${fulfillmentId}/cancel`, {
    method: "POST",
    body: { reason },
  });
}

export function getFulfillmentWarehouses() {
  return apiRequest<FulfillmentWarehouse[]>(`${base}/warehouses`);
}

export function getFulfillmentStorageLocations(warehouseId: string) {
  return apiRequest<FulfillmentStorageLocation[]>(
    `${base}/warehouses/${warehouseId}/storage-locations`,
  );
}

export function getFulfillmentAvailability(inventoryItemId: string) {
  return apiRequest<FulfillmentAvailability>(
    `${base}/availability/${inventoryItemId}`,
  );
}
