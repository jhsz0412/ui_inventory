import type { Requisition } from "@/features/requisitions/types/requisition";

/**
 * Numeric values come directly from Approvals.Domain.Enums. The API does not
 * configure a string enum converter, so these are serialized as numbers.
 */
export type ApprovalStepStatus = 1 | 2 | 3 | 4;

export type ApprovalAuditAction = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type ApprovalWorkflowStep = {
  id: string;
  approverEmployeeId: string;
  approverEmployeeName: string | null;
  sequenceOrder: number;
};

export type ApprovalWorkflow = {
  id: string;
  departmentId: string;
  name: string;
  isActive: boolean;
  createdAtUtc: string;
  updatedAtUtc: string;
  steps: ApprovalWorkflowStep[];
};

export type ApprovalWorkflowStepRequest = {
  approverEmployeeId: string;
  sequenceOrder: number;
};

export type CreateApprovalWorkflowRequest = {
  departmentId: string;
  name: string;
  steps: ApprovalWorkflowStepRequest[];
};

export type UpdateApprovalWorkflowRequest = {
  name: string;
  steps: ApprovalWorkflowStepRequest[];
};

export type SetApprovalWorkflowStatusRequest = {
  isActive: boolean;
};

export type RequisitionApprovalStep = {
  id: string;
  approverEmployeeId: string;
  approverEmployeeName: string | null;
  sequenceOrder: number;
  status: ApprovalStepStatus;
  actedAtUtc: string | null;
  comments: string | null;
};

export type RequisitionApproval = {
  id: string;
  requisitionId: string;
  departmentId: string;
  isCompleted: boolean;
  isRejected: boolean;
  startedAtUtc: string;
  completedAtUtc: string | null;
  currentApproverEmployeeId: string | null;
  currentApproverEmployeeName: string | null;
  steps: RequisitionApprovalStep[];
};

export type PendingApproval = {
  approvalId: string;
  stepId: string;
  requisitionId: string;
  requisitionNumber: string;
  departmentId: string;
  departmentName: string | null;
  requestedByEmployeeId: string;
  requestedByEmployeeName: string | null;
  requisitionRequestedAtUtc: string;
  approvalStartedAtUtc: string;
  currentSequenceOrder: number;
  totalSteps: number;
  approvalStatus: string;
  requisitionStatus: string;
  stepStatus: ApprovalStepStatus;
};

export type PendingApprovalPage = {
  page: number;
  pageSize: number;
  totalCount: number;
  items: PendingApproval[];
};

export type ApprovalAuditLog = {
  id: string;
  requisitionApprovalId: string | null;
  requisitionId: string | null;
  departmentId: string | null;
  departmentApprovalWorkflowId: string | null;
  actorEmployeeId: string;
  actorEmployeeName: string | null;
  action: ApprovalAuditAction;
  sequenceOrder: number | null;
  previousStatus: string | null;
  newStatus: string | null;
  comments: string | null;
  occurredAtUtc: string;
};

export type ApprovalDecisionRequest = {
  comments: string | null;
};

export type ApprovalDecisionResponse = {
  approval: RequisitionApproval;
  requisition?: Requisition;
};
