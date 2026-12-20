import type { Requisition } from "@/features/requisitions/types/requisition";

/**
 * Numeric values come directly from Approvals.Domain.Enums. The API does not
 * configure a string enum converter, so these are serialized as numbers.
 */
export type ApprovalStepStatus = 1 | 2 | 3 | 4 | 5;

export type ApprovalAuditAction = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

/**
 * The business process a workflow governs. A department may keep one active
 * workflow of each type, so requisition and PPMP approval never compete for
 * the same activation slot.
 */
export type ApprovalType = 1 | 2;

export type ApprovalWorkflowDepartmentOption = {
  id: string;
  name: string;
  code: string | null;
  isActive: boolean;
  canManage: boolean;
};

export type ApprovalWorkflowApproverOption = {
  id: string;
  name: string;
  employeeNumber: string;
};

export type ApprovalWorkflowStep = {
  id: string;
  approverEmployeeId: string;
  approverEmployeeName: string | null;
  sequenceOrder: number;
};

export type ApprovalWorkflow = {
  id: string;
  departmentId: string;
  approvalType: ApprovalType;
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
  approvalType: ApprovalType;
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
  isCancelled?: boolean;
  startedAtUtc: string;
  completedAtUtc: string | null;
  currentApproverEmployeeId: string | null;
  currentApproverEmployeeName: string | null;
  steps: RequisitionApprovalStep[];
};

/**
 * One work item in the approval inbox. `approvalType` identifies whether
 * `subjectId`/`subjectNumber`/`subjectStatus` describe a requisition or a PPMP,
 * so the inbox can show both processes in one list.
 */
export type PendingApproval = {
  approvalType: ApprovalType;
  approvalId: string;
  stepId: string;
  subjectId: string;
  subjectNumber: string;
  departmentId: string;
  departmentName: string | null;
  requestedByEmployeeId: string;
  requestedByEmployeeName: string | null;
  requestedAtUtc: string;
  approvalStartedAtUtc: string;
  currentSequenceOrder: number;
  totalSteps: number;
  approvalStatus: string;
  subjectStatus: string;
  stepStatus: ApprovalStepStatus;
};

export type PpmpApprovalStep = {
  id: string;
  approverEmployeeId: string;
  approverEmployeeName: string | null;
  sequenceOrder: number;
  status: ApprovalStepStatus;
  actedAtUtc: string | null;
  comments: string | null;
};

/**
 * The approval chain of a single PPMP. Mirrors the requisition approval shape
 * so the detail page can show the current approver and decide whether the
 * signed-in employee may act.
 */
export type PpmpApproval = {
  id: string;
  ppmpId: string;
  departmentId: string;
  isCompleted: boolean;
  isRejected: boolean;
  isCancelled: boolean;
  startedAtUtc: string;
  completedAtUtc: string | null;
  currentApproverEmployeeId: string | null;
  currentApproverEmployeeName: string | null;
  steps: PpmpApprovalStep[];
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
  approvalId?: string;
  comments: string | null;
};

export type ApprovalDecisionResponse = {
  approval: RequisitionApproval;
  requisition?: Requisition;
};
