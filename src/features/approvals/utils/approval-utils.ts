import { ApiError } from "@/services/api-error";
import type { Employee } from "@/features/organization/employees/types/employee";
import { getEmployeeListName } from "@/features/organization/employees/utils/employee-utils";
import type {
  ApprovalAuditAction,
  ApprovalStepStatus,
  ApprovalType,
} from "@/features/approvals/types/approval";
import type { RequisitionStatus } from "@/features/requisitions/types/requisition";
import type { PpmpStatus } from "@/features/planning/types/ppmp";

export const APPROVAL_TYPE_LABELS: Record<ApprovalType, string> = {
  1: "Requisition",
  2: "PPMP",
};

/** Order used by every approval type selector. */
export const APPROVAL_TYPE_OPTIONS: ApprovalType[] = [1, 2];

export function getApprovalTypeLabel(approvalType: number) {
  return (
    APPROVAL_TYPE_LABELS[approvalType as ApprovalType] ??
    `Type ${approvalType}`
  );
}

/** Plural noun used inside sentences, for example "requisitions". */
export function getApprovalTypePluralNoun(approvalType: number) {
  return approvalType === 2 ? "PPMPs" : "requisitions";
}

export const APPROVAL_STEP_STATUS_LABELS: Record<
  ApprovalStepStatus,
  string
> = {
  1: "Pending",
  2: "Approved",
  3: "Rejected",
  4: "Skipped",
};

export const APPROVAL_AUDIT_ACTION_LABELS: Record<
  ApprovalAuditAction,
  string
> = {
  1: "Workflow created",
  2: "Workflow updated",
  3: "Approval started",
  4: "Step approved",
  5: "Step rejected",
  6: "Approval completed",
  7: "Approval cancelled",
  8: "Workflow activated",
  9: "Workflow deactivated",
  10: "Approval rejected",
};

const requisitionStatuses: RequisitionStatus[] = [
  "Draft",
  "Submitted",
  "Approved",
  "Rejected",
  "Cancelled",
  "Fulfilled",
  "FulfillmentInProgress",
];

export function toRequisitionStatus(
  value: string,
): RequisitionStatus | null {
  return requisitionStatuses.find((status) => status === value) ?? null;
}

const ppmpStatuses: PpmpStatus[] = [
  "Draft",
  "Submitted",
  "ReturnedForRevision",
  "Approved",
  "Rejected",
];

export function toPpmpStatus(value: string): PpmpStatus | null {
  return ppmpStatuses.find((status) => status === value) ?? null;
}

/** Human label for the document a pending approval belongs to. */
export function getApprovalSubjectLabel(approvalType: number) {
  return approvalType === 2 ? "PPMP" : "Requisition";
}

export function getApprovalActionLabel(action: number) {
  return (
    APPROVAL_AUDIT_ACTION_LABELS[action as ApprovalAuditAction] ??
    `Action ${action}`
  );
}

export function getApprovalStepStatusLabel(status: number) {
  return (
    APPROVAL_STEP_STATUS_LABELS[status as ApprovalStepStatus] ??
    `Status ${status}`
  );
}

export function getApprovalStatusLabel(status: string) {
  switch (status) {
    case "PendingApproval":
      return "Pending approval";
    case "Completed":
      return "Completed";
    case "Rejected":
      return "Rejected";
    default:
      return status;
  }
}

export function getEmployeeOptionLabel(employee: Employee) {
  return `${getEmployeeListName(employee)} (${employee.employeeNumber})`;
}

export function getApprovalsErrorMessage(
  error: unknown,
  fallback: string,
) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 403) {
      return error.message ||
        "You do not have permission to perform this action.";
    }

    if (error.status === 409) {
      return error.message ||
        "This change conflicts with an existing record. Refresh and try again.";
    }

    return error.message;
  }

  return fallback;
}
