import { LoaderCircle, ScrollText } from "lucide-react";

import {
  useApprovalWorkflowAudit,
  useRequisitionApprovalAudit,
} from "@/features/approvals/hooks/use-approvals";
import {
  getApprovalActionLabel,
  getApprovalsErrorMessage,
  getEmployeeReference,
} from "@/features/approvals/utils/approval-utils";
import type { Employee } from "@/features/organization/employees/types/employee";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { Button } from "@/components/ui/button";

type ApprovalAuditHistoryProps = {
  workflowId?: string;
  requisitionId?: string;
  employees?: Employee[];
};

export default function ApprovalAuditHistory({
  workflowId,
  requisitionId,
  employees,
}: ApprovalAuditHistoryProps) {
  const workflowAuditQuery = useApprovalWorkflowAudit(
    workflowId ?? null,
    Boolean(workflowId),
  );
  const requisitionAuditQuery = useRequisitionApprovalAudit(
    requisitionId ?? null,
    Boolean(requisitionId),
  );

  const query = workflowId ? workflowAuditQuery : requisitionAuditQuery;
  const entries = query.data ?? [];

  if (query.isPending) {
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground"
      >
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        Loading audit history...
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className="p-8 text-center">
        <p className="font-medium">Unable to load audit history</p>
        <p className="mt-2 text-sm text-muted-foreground">
          {getApprovalsErrorMessage(
            query.error,
            "An unexpected error occurred.",
          )}
        </p>
        <Button
          type="button"
          variant="outline"
          onClick={() => void query.refetch()}
          className="mt-4 h-10 px-4"
        >
          Try again
        </Button>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center p-10 text-center">
        <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <ScrollText className="size-5" aria-hidden="true" />
        </span>
        <p className="mt-3 font-medium">No audit history yet</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">
          Approval actions are recorded here automatically. These records are
          read-only.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
          <tr>
            <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
              Action
            </th>
            <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
              Actor employee ID
            </th>
            <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
              Previous status
            </th>
            <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
              New status
            </th>
            <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
              Sequence
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Comments
            </th>
            <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
              Date and time
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-border">
          {entries.map((entry) => {
            const actor = getEmployeeReference(
              employees,
              entry.actorEmployeeId,
            );

            return (
              <tr key={entry.id} className="hover:bg-muted/30">
                <td className="whitespace-nowrap px-4 py-3 font-medium">
                  {getApprovalActionLabel(entry.action)}
                </td>
                <td className="px-4 py-3">
                  {actor ? (
                    <>
                      <span className="block font-medium">{actor.name}</span>
                      <span
                        className="mt-0.5 block font-mono text-xs text-muted-foreground"
                        title={entry.actorEmployeeId}
                      >
                        {actor.employeeNumber}
                      </span>
                    </>
                  ) : (
                    <span
                      className="font-mono text-xs text-muted-foreground"
                      title={entry.actorEmployeeId}
                    >
                      {entry.actorEmployeeId}
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                  {entry.previousStatus ?? "—"}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                  {entry.newStatus ?? "—"}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                  {entry.sequenceOrder ?? "—"}
                </td>
                <td className="max-w-sm px-4 py-3 text-muted-foreground">
                  {entry.comments || "—"}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                  {formatDateTime(entry.occurredAtUtc)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
