import { ApiError } from "@/services/api-error";
import type { Employee } from "@/features/organization/employees/types/employee";
import { getEmployeeListName } from "@/features/organization/employees/utils/employee-utils";
import type {
  ApprovalAuditAction,
  ApprovalStepStatus,
} from "@/features/approvals/types/approval";
import type { RequisitionStatus } from "@/features/requisitions/types/requisition";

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

export function getEmployeeReference(
  employees: Employee[] | undefined,
  employeeId: string | null | undefined,
) {
  if (!employeeId) {
    return null;
  }

  const employee = (employees ?? []).find((item) => item.id === employeeId);

  if (!employee) {
    return null;
  }

  return {
    name: getEmployeeListName(employee),
    employeeNumber: employee.employeeNumber,
    label: getEmployeeOptionLabel(employee),
  };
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
