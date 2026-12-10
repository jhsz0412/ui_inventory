import { apiRequest } from "@/services/api-client";
import type { Requisition } from "@/features/requisitions/types/requisition";

export type CreateRequisitionRequest = {
  requestedByEmployeeId: string;
  departmentId: string;
  fiscalYearId: string;
  purpose: string;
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
