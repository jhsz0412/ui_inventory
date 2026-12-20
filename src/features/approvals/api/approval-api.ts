import { apiRequest } from "@/services/api-client";
import type {
  ApprovalAuditLog,
  ApprovalDecisionRequest,
  ApprovalDecisionResponse,
  ApprovalType,
  ApprovalWorkflow,
  ApprovalWorkflowApproverOption,
  ApprovalWorkflowDepartmentOption,
  CreateApprovalWorkflowRequest,
  PendingApprovalPage,
  PpmpApproval,
  RequisitionApproval,
  SetApprovalWorkflowStatusRequest,
  UpdateApprovalWorkflowRequest,
} from "@/features/approvals/types/approval";

export type ApprovalInboxParams = {
  page: number;
  pageSize: number;
  departmentId?: string;
};

function buildInboxQuery(params: ApprovalInboxParams) {
  const searchParams = new URLSearchParams({
    page: String(params.page),
    pageSize: String(params.pageSize),
  });

  if (params.departmentId) {
    searchParams.set("departmentId", params.departmentId);
  }

  return searchParams.toString();
}

export function getApprovalWorkflowsByDepartment(
  departmentId: string,
  approvalType?: ApprovalType,
) {
  const searchParams = new URLSearchParams();

  if (approvalType) {
    searchParams.set("approvalType", String(approvalType));
  }

  const query = searchParams.toString();

  return apiRequest<ApprovalWorkflow[]>(
    `/api/approvals/workflows/department/${departmentId}${
      query ? `?${query}` : ""
    }`,
  );
}

export function getApprovalWorkflow(id: string) {
  return apiRequest<ApprovalWorkflow>(`/api/approvals/workflows/${id}`);
}

export function getApprovalWorkflowDepartments() {
  return apiRequest<ApprovalWorkflowDepartmentOption[]>("/api/approvals/workflows/departments");
}

export function getApprovalWorkflowApprovers() {
  return apiRequest<ApprovalWorkflowApproverOption[]>("/api/approvals/workflows/approvers");
}

export function createApprovalWorkflow(
  request: CreateApprovalWorkflowRequest,
) {
  return apiRequest<ApprovalWorkflow>("/api/approvals/workflows", {
    method: "POST",
    body: request,
  });
}

export function updateApprovalWorkflow(
  id: string,
  request: UpdateApprovalWorkflowRequest,
) {
  return apiRequest<ApprovalWorkflow>(`/api/approvals/workflows/${id}`, {
    method: "PUT",
    body: request,
  });
}

export function setApprovalWorkflowStatus(
  id: string,
  request: SetApprovalWorkflowStatusRequest,
) {
  return apiRequest<ApprovalWorkflow>(`/api/approvals/workflows/${id}/status`, {
    method: "PATCH",
    body: request,
  });
}

export function getApprovalWorkflowAudit(workflowId: string) {
  return apiRequest<ApprovalAuditLog[]>(
    `/api/approvals/workflows/${workflowId}/audit`,
  );
}

export function getApprovalInbox(params: ApprovalInboxParams) {
  return apiRequest<PendingApprovalPage>(
    `/api/approvals/inbox?${buildInboxQuery(params)}`,
  );
}

export function getRequisitionApproval(requisitionId: string) {
  return apiRequest<RequisitionApproval>(
    `/api/approvals/requisitions/${requisitionId}`,
  );
}

export function getPpmpApproval(ppmpId: string) {
  return apiRequest<PpmpApproval>(`/api/approvals/ppmps/${ppmpId}`);
}

export function getRequisitionApprovalAudit(requisitionId: string) {
  return apiRequest<ApprovalAuditLog[]>(
    `/api/approvals/requisitions/${requisitionId}/audit`,
  );
}

export function approveRequisition(
  requisitionId: string,
  request: ApprovalDecisionRequest,
) {
  return apiRequest<ApprovalDecisionResponse>(
    `/api/requisitions/${requisitionId}/approve`,
    {
      method: "POST",
      body: request,
    },
  );
}

export function rejectRequisition(
  requisitionId: string,
  request: ApprovalDecisionRequest,
) {
  return apiRequest<ApprovalDecisionResponse>(
    `/api/requisitions/${requisitionId}/reject`,
    {
      method: "POST",
      body: request,
    },
  );
}

export function returnRequisition(
  requisitionId: string,
  request: ApprovalDecisionRequest,
) {
  return apiRequest<ApprovalDecisionResponse>(
    `/api/requisitions/${requisitionId}/return`,
    { method: "POST", body: request },
  );
}
