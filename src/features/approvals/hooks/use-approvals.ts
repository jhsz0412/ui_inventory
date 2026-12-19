import { keepPreviousData, useQuery } from "@tanstack/react-query";

import {
  getApprovalInbox,
  getApprovalWorkflow,
  getApprovalWorkflowApprovers,
  getApprovalWorkflowAudit,
  getApprovalWorkflowDepartments,
  getApprovalWorkflowsByDepartment,
  getPpmpApproval,
  getRequisitionApproval,
  getRequisitionApprovalAudit,
  type ApprovalInboxParams,
} from "@/features/approvals/api/approval-api";
import type { ApprovalType } from "@/features/approvals/types/approval";
import { useAuth } from "@/features/auth/hooks/use-auth";

export const approvalsQueryKey = ["approvals"] as const;
export const approvalWorkflowsQueryKey = [
  ...approvalsQueryKey,
  "workflows",
] as const;
export const approvalInboxQueryKey = [
  ...approvalsQueryKey,
  "inbox",
] as const;
export const requisitionApprovalsQueryKey = [
  ...approvalsQueryKey,
  "requisitions",
] as const;
export const ppmpApprovalsQueryKey = [
  ...approvalsQueryKey,
  "ppmps",
] as const;

export function useApprovalWorkflowsByDepartment(
  departmentId: string | null,
  approvalType: ApprovalType | null = null,
  enabled = true,
) {
  return useQuery({
    queryKey: [
      ...approvalWorkflowsQueryKey,
      "department",
      departmentId ?? "none",
      approvalType ?? "all",
    ],
    queryFn: () =>
      getApprovalWorkflowsByDepartment(
        departmentId as string,
        approvalType ?? undefined,
      ),
    enabled: Boolean(departmentId) && enabled,
    staleTime: 0,
  });
}

export function useApprovalWorkflowDepartments(enabled = true) {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...approvalWorkflowsQueryKey, "department-options", user?.id],
    queryFn: getApprovalWorkflowDepartments,
    enabled,
  });
}

export function useApprovalWorkflowApprovers() {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...approvalWorkflowsQueryKey, "approver-options", user?.id],
    queryFn: getApprovalWorkflowApprovers,
  });
}

export function useApprovalWorkflow(id: string | null) {
  return useQuery({
    queryKey: [...approvalWorkflowsQueryKey, "detail", id],
    queryFn: () => getApprovalWorkflow(id as string),
    enabled: Boolean(id),
    staleTime: 0,
  });
}

export function useApprovalWorkflowAudit(
  workflowId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: [...approvalWorkflowsQueryKey, "audit", workflowId ?? "none"],
    queryFn: () => getApprovalWorkflowAudit(workflowId as string),
    enabled: Boolean(workflowId) && enabled,
    staleTime: 0,
  });
}

export function useApprovalInbox(
  params: ApprovalInboxParams,
  enabled = true,
) {
  return useQuery({
    queryKey: [...approvalInboxQueryKey, params],
    queryFn: () => getApprovalInbox(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

export function useRequisitionApproval(
  requisitionId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: [...requisitionApprovalsQueryKey, requisitionId ?? "none"],
    queryFn: () => getRequisitionApproval(requisitionId as string),
    enabled: Boolean(requisitionId) && enabled,
    staleTime: 0,
  });
}

export function usePpmpApproval(ppmpId: string | null, enabled = true) {
  return useQuery({
    queryKey: [...ppmpApprovalsQueryKey, ppmpId ?? "none"],
    queryFn: () => getPpmpApproval(ppmpId as string),
    enabled: Boolean(ppmpId) && enabled,
    staleTime: 0,
  });
}

export function useRequisitionApprovalAudit(
  requisitionId: string | null,
  enabled = true,
) {
  return useQuery({
    queryKey: [
      ...requisitionApprovalsQueryKey,
      "audit",
      requisitionId ?? "none",
    ],
    queryFn: () => getRequisitionApprovalAudit(requisitionId as string),
    enabled: Boolean(requisitionId) && enabled,
    staleTime: 0,
  });
}
