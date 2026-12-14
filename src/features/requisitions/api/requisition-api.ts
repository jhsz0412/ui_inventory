import { apiRequest } from "@/services/api-client";
import type { Requisition } from "@/features/requisitions/types/requisition";

/**
 * The backend takes the requester from the authenticated employee, so the
 * request must not send a requester identifier.
 */
export type CreateRequisitionRequest = {
  departmentId: string;
  fiscalYearId: string;
  purpose: string;
  receivedByEmployeeId?: string | null;
};

export type AddRequisitionItemRequest = {
  ppmpItemId: string;
  inventoryItemId: string;
  quantityRequested: number;
  notes: string | null;
};

export function getRequisitions() {
  return apiRequest<Requisition[]>("/api/requisitions");
}

export function getRequisition(id: string) {
  return apiRequest<Requisition>(`/api/requisitions/${id}`);
}

export function createRequisition(request: CreateRequisitionRequest) {
  return apiRequest<Requisition>("/api/requisitions", {
    method: "POST",
    body: request,
  });
}

export function addRequisitionItem(
  id: string,
  request: AddRequisitionItemRequest,
) {
  return apiRequest<Requisition>(`/api/requisitions/${id}/items`, {
    method: "POST",
    body: request,
  });
}
