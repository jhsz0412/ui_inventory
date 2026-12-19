import { apiRequest } from "@/services/api-client";

export type RequisitionDeliveryReceipt = {
  id: string;
  deliveryNumber: string;
  status: string;
  canConfirm: boolean;
  items: {
    id: string;
    itemName: string | null;
    unitOfMeasure: string | null;
    expectedQuantity: number;
    receivedQuantity: number;
    remainingQuantity: number;
  }[];
};

function receivingPath(requisitionId: string) {
  return `/api/requisitions/${encodeURIComponent(requisitionId)}/receiving`;
}

export function getRequisitionDeliveries(requisitionId: string) {
  return apiRequest<RequisitionDeliveryReceipt[]>(receivingPath(requisitionId));
}

export function confirmRequisitionReceipt(
  requisitionId: string,
  deliveryId: string,
  body: { requestId: string; items: { deliveryItemId: string; quantityReceived: number }[] },
) {
  return apiRequest<void>(`${receivingPath(requisitionId)}/${encodeURIComponent(deliveryId)}/receipts`, {
    method: "POST", body,
  });
}
