import { LoaderCircle, ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

import ApprovalAuditHistory from "@/features/approvals/components/ApprovalAuditHistory";
import { useRequisitionApproval } from "@/features/approvals/hooks/use-approvals";
import {
  getApprovalStepStatusLabel,
  getApprovalsErrorMessage,
} from "@/features/approvals/utils/approval-utils";
import type { Requisition } from "@/features/requisitions/types/requisition";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";

type RequisitionApprovalProgressProps = {
  requisition: Requisition;
};

/**
 * Approval progress and read-only approval history for one requisition.
 *
 * Both reads are gated by `requisitions.read` on the backend. The decision
 * itself is not duplicated here: approve and reject stay in the approval
 * inbox, which enforces the current-approver rule.
 */
export default function RequisitionApprovalProgress({
  requisition,
}: RequisitionApprovalProgressProps) {
  const approvalQuery = useRequisitionApproval(requisition.id);
  const approval = approvalQuery.data;
  const summary = requisition.approval;

  const currentApproverName = approval?.currentApproverEmployeeName ?? null;

  const isNotStarted =
    approvalQuery.isError &&
    approvalQuery.error instanceof ApiError &&
    approvalQuery.error.status === 404;

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="border-b border-border p-4">
        <h2 className="font-semibold">Approval progress</h2>
        {currentApproverName && requisition.status === "Submitted" && (
          <Link className="mt-1 inline-block text-sm text-primary hover:underline"
            to={`/approvals/inbox/${requisition.id}`}>
            Open approval details
          </Link>
        )}
      </div>

      <div className="grid gap-4 border-b border-border p-4 sm:grid-cols-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Approval state
          </p>
          <p className="mt-1 font-semibold">
            {requisition.status === "Returned"
              ? "Returned for revision"
              : approval?.isCancelled || requisition.status === "Cancelled"
                ? "Closed"
                : summary?.isCompleted
              ? "Completed"
              : summary?.isRejected
                ? "Rejected"
                : approval || summary
                  ? "Pending"
                  : "Not started"}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Approved by
          </p>
          <p className="mt-1 font-semibold">
            {summary?.approvedBy?.fullName ?? "—"}
          </p>
          <p className="text-xs text-muted-foreground">
            {summary?.approvedAtUtc
              ? formatDateTime(summary.approvedAtUtc)
              : "Not approved yet"}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Current approver
          </p>
          <p className="mt-1 font-semibold">{currentApproverName ?? "—"}</p>
        </div>
      </div>

      {approvalQuery.isPending ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 p-8 text-sm text-muted-foreground"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Loading approval steps...
        </div>
      ) : isNotStarted ? (
        <div className="flex flex-col items-center p-8 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-medium">No approval process yet</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Submitting the requisition starts the department's requisition
            approval workflow.
          </p>
        </div>
      ) : approvalQuery.isError ? (
        <div className="p-8 text-center">
          <p className="font-medium">Unable to load approval steps</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {getApprovalsErrorMessage(
              approvalQuery.error,
              "An unexpected error occurred.",
            )}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void approvalQuery.refetch()}
            className="mt-4 h-10 px-4"
          >
            Try again
          </Button>
        </div>
      ) : !approval || approval.steps.length === 0 ? (
        <div className="p-8 text-center text-sm text-muted-foreground">
          The approval has no steps yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                  Step
                </th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                  Approver
                </th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                  Acted
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Comments
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {[...approval.steps]
                .sort((left, right) => left.sequenceOrder - right.sequenceOrder)
                .map((step) => (
                  <tr key={step.id} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {step.sequenceOrder}
                    </td>
                    <td className="px-4 py-3">
                      {step.approverEmployeeName ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {getApprovalStepStatusLabel(approval.isCancelled && step.status === 1 ? 4 : step.status)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {step.actedAtUtc ? formatDateTime(step.actedAtUtc) : "—"}
                    </td>
                    <td className="max-w-sm px-4 py-3 text-muted-foreground">
                      {step.comments || "—"}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="border-t border-border">
        <div className="px-4 pt-4">
          <h3 className="text-sm font-semibold">Approval history</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Append-only audit trail recorded by the Approvals module.
          </p>
        </div>
        <ApprovalAuditHistory requisitionId={requisition.id} />
      </div>
    </div>
  );
}
