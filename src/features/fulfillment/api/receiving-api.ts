import type {
  ReceiveDeliveryRequest, ReceivingDelivery, ReceivingDeliveryDetails, ReceivingEmployee,
  ReceivingExceptionRequest, ReceivingResolutionRequest, ReceivingReturnRequest,
} from "@/features/fulfillment/types/receiving";
import { apiRequest } from "@/services/api-client";

const base = "/api/fulfillment/receiving";

export function getReceivingDeliveries() {
  return apiRequest<ReceivingDelivery[]>(base);
}

export function getReceivingDelivery(id: string) {
  return apiRequest<ReceivingDeliveryDetails>(`${base}/${id}`);
}

export function getReceivingEmployees() {
  return apiRequest<ReceivingEmployee[]>(`${base}/receivers`);
}

export function recordDeliveryReceipt(id: string, body: ReceiveDeliveryRequest) {
  return apiRequest<ReceivingDeliveryDetails>(`${base}/${id}/receipts`, { method: "POST", body });
}

export function recordReceivingException(id: string, body: ReceivingExceptionRequest) {
  return apiRequest<ReceivingDeliveryDetails>(`${base}/${id}/exceptions`, { method: "POST", body });
}

export function reviewReceivingException(id: string, exceptionId: string, requestId: string) {
  return apiRequest<ReceivingDeliveryDetails>(`${base}/${id}/exceptions/${exceptionId}/review`, {
    method: "PATCH", body: { requestId },
  });
}

export function resolveReceivingException(id: string, exceptionId: string, body: ReceivingResolutionRequest) {
  return apiRequest<ReceivingDeliveryDetails>(`${base}/${id}/exceptions/${exceptionId}/resolve`, {
    method: "PATCH", body,
  });
}

export function recordReceivingReturn(id: string, body: ReceivingReturnRequest) {
  return apiRequest<ReceivingDeliveryDetails>(`${base}/${id}/returns`, { method: "POST", body });
}
