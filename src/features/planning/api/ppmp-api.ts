import { apiRequest } from "@/services/api-client";
import type {
  Ppmp,
  PpmpItem,
  PpmpItemUtilization,
  PpmpStatus,
  PpmpUtilization,
} from "@/features/planning/types/ppmp";

export type PpmpFilter = {
  fiscalYearId?: string;
  departmentId?: string;
  status?: PpmpStatus;
};

export type CreatePpmpRequest = {
  fiscalYearId: string;
  departmentId: string;
  code: string;
  description: string | null;
};

export type UpdatePpmpRequest = {
  code: string;
  description: string | null;
};

export type AddPpmpItemRequest = {
  inventoryItemId: string;
  plannedQuantity: number;
  estimatedUnitCost: number;
};

export type UpdatePpmpItemRequest = {
  plannedQuantity: number;
  estimatedUnitCost: number;
};

export type PpmpApprovalActionRequest = {
  comments: string | null;
};

export function buildFilterQuery(filter: PpmpFilter) {
  const params = new URLSearchParams();

  if (filter.fiscalYearId) {
    params.set("fiscalYearId", filter.fiscalYearId);
  }

  if (filter.departmentId) {
    params.set("departmentId", filter.departmentId);
  }

  if (filter.status) {
    params.set("status", filter.status);
  }

  const query = params.toString();

  return query ? `?${query}` : "";
}

export function getPpmps(filter: PpmpFilter = {}) {
  return apiRequest<Ppmp[]>(`/api/planning/ppmps${buildFilterQuery(filter)}`);
}

export function getPpmp(id: string) {
  return apiRequest<Ppmp>(`/api/planning/ppmps/${id}`);
}

export function createPpmp(request: CreatePpmpRequest) {
  return apiRequest<Ppmp>("/api/planning/ppmps", {
    method: "POST",
    body: request,
  });
}

export function updatePpmp(id: string, request: UpdatePpmpRequest) {
  return apiRequest<Ppmp>(`/api/planning/ppmps/${id}`, {
    method: "PUT",
    body: request,
  });
}

export function getPpmpItems(id: string) {
  return apiRequest<PpmpItem[]>(`/api/planning/ppmps/${id}/items`);
}

export function addPpmpItem(id: string, request: AddPpmpItemRequest) {
  return apiRequest<Ppmp>(`/api/planning/ppmps/${id}/items`, {
    method: "POST",
    body: request,
  });
}

export function updatePpmpItem(
  id: string,
  itemId: string,
  request: UpdatePpmpItemRequest,
) {
  return apiRequest<Ppmp>(`/api/planning/ppmps/${id}/items/${itemId}`, {
    method: "PUT",
    body: request,
  });
}

export function removePpmpItem(id: string, itemId: string) {
  return apiRequest<Ppmp>(`/api/planning/ppmps/${id}/items/${itemId}`, {
    method: "DELETE",
  });
}

function executeApprovalAction(
  id: string,
  action: "submit" | "approve" | "return-for-revision" | "reject",
  request: PpmpApprovalActionRequest,
) {
  return apiRequest<Ppmp>(`/api/planning/ppmps/${id}/${action}`, {
    method: "POST",
    body: request,
  });
}

export function submitPpmp(
  id: string,
  request: PpmpApprovalActionRequest = { comments: null },
) {
  return executeApprovalAction(id, "submit", request);
}

export function approvePpmp(
  id: string,
  request: PpmpApprovalActionRequest = { comments: null },
) {
  return executeApprovalAction(id, "approve", request);
}

export function returnPpmpForRevision(
  id: string,
  request: PpmpApprovalActionRequest = { comments: null },
) {
  return executeApprovalAction(id, "return-for-revision", request);
}

export function rejectPpmp(
  id: string,
  request: PpmpApprovalActionRequest = { comments: null },
) {
  return executeApprovalAction(id, "reject", request);
}

export function getPpmpUtilization(id: string) {
  return apiRequest<PpmpUtilization>(`/api/planning/ppmps/${id}/utilization`);
}

export function getPpmpItemUtilization(id: string, itemId: string) {
  return apiRequest<PpmpItemUtilization>(
    `/api/planning/ppmps/${id}/utilization/items/${itemId}`,
  );
}
