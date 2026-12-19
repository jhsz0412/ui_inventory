import { apiRequest } from "@/services/api-client";
import type { Requisition, RequisitionSlip } from "@/features/requisitions/types/requisition";
import type {
  CreateCorrectionRequest,
  CreateIssuanceRequest,
  CreateReturnRequest,
  RequisitionIssuanceCorrection,
  RequisitionIssuanceDetail,
  RequisitionIssuanceReturn,
  RequisitionIssuanceSummary,
} from "@/features/requisitions/types/issuance";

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

export function getRequisitionSlip(id: string) {
  return apiRequest<RequisitionSlip>(`/api/requisitions/${id}/slip`);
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

export type AddRequisitionItemsRequest = {
  items: AddRequisitionItemRequest[];
};

/** Saves every selected PPMP line in one atomic server transaction. */
export function addRequisitionItems(
  id: string,
  request: AddRequisitionItemsRequest,
) {
  return apiRequest<Requisition>(`/api/requisitions/${id}/items/bulk`, {
    method: "POST",
    body: request,
  });
}

export type UpdateRequisitionItemRequest = {
  /** Backend rejects zero or negative quantities. */
  quantityRequested: number;
  notes: string | null;
};

export function updateRequisitionItem(
  id: string,
  itemId: string,
  request: UpdateRequisitionItemRequest,
) {
  return apiRequest<Requisition>(
    `/api/requisitions/${id}/items/${itemId}`,
    {
      method: "PUT",
      body: request,
    },
  );
}

export function removeRequisitionItem(id: string, itemId: string) {
  return apiRequest<Requisition>(`/api/requisitions/${id}/items/${itemId}`, {
    method: "DELETE",
  });
}

export type UpdateRequisitionReceivedByRequest = {
  /** A null value clears the designation. */
  receivedByEmployeeId: string | null;
};

export function updateRequisitionReceivedBy(
  id: string,
  request: UpdateRequisitionReceivedByRequest,
) {
  return apiRequest<Requisition>(`/api/requisitions/${id}/received-by`, {
    method: "PUT",
    body: request,
  });
}

/**
 * `POST /api/requisitions/{id}/submit` returns `{ requisition, approval }` from
 * the approval coordinator. Only the requisition is used by the UI.
 */
export type SubmitRequisitionResponse = {
  requisition?: Requisition;
  approval?: unknown;
};

export function submitRequisition(id: string) {
  return apiRequest<SubmitRequisitionResponse>(
    `/api/requisitions/${id}/submit`,
    { method: "POST" },
  );
}

export function cancelRequisition(id: string) {
  return apiRequest<Requisition>(`/api/requisitions/${id}/cancel`, {
    method: "POST",
  });
}

/**
 * Warehouse issuance. The backend supplies the issuance number, the issuing
 * employee and the timestamp, deducts stock at the selected storage locations
 * and accumulates the requisition item fulfilled quantities in one transaction.
 */
export function createRequisitionIssuance(
  id: string,
  request: CreateIssuanceRequest,
) {
  return apiRequest<RequisitionIssuanceDetail>(
    `/api/requisitions/${id}/issuances`,
    {
      method: "POST",
      body: request,
    },
  );
}

export function getRequisitionIssuances(id: string) {
  return apiRequest<RequisitionIssuanceSummary[]>(`/api/requisitions/${id}/issuances`);
}

export function getRequisitionIssuance(issuanceId: string) {
  return apiRequest<RequisitionIssuanceDetail>(`/api/issuances/${issuanceId}`);
}

/** Returns and corrections hang off the issuance document, not the RIS. */
export function getIssuanceReturns(issuanceId: string) {
  return apiRequest<RequisitionIssuanceReturn[]>(
    `/api/issuances/${issuanceId}/returns`,
  );
}

export function createIssuanceReturn(
  issuanceId: string,
  request: CreateReturnRequest,
) {
  return apiRequest<RequisitionIssuanceReturn>(
    `/api/issuances/${issuanceId}/returns`,
    {
      method: "POST",
      body: request,
    },
  );
}

export function getIssuanceCorrections(issuanceId: string) {
  return apiRequest<RequisitionIssuanceCorrection[]>(
    `/api/issuances/${issuanceId}/corrections`,
  );
}

export function createIssuanceCorrection(
  issuanceId: string,
  request: CreateCorrectionRequest,
) {
  return apiRequest<RequisitionIssuanceCorrection>(
    `/api/issuances/${issuanceId}/corrections`,
    {
      method: "POST",
      body: request,
    },
  );
}
