import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

import ApprovalAuditHistory from "@/features/approvals/components/ApprovalAuditHistory";
import { useApprovalWorkflow } from "@/features/approvals/hooks/use-approvals";
import {
  getApprovalsErrorMessage,
  getEmployeeOptionLabel,
} from "@/features/approvals/utils/approval-utils";
import { useDepartments } from "@/features/organization/departments/hooks/use-departments";
import { useEmployees } from "@/features/organization/employees/hooks/use-employees";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type WorkflowDetailsDialogProps = {
  workflowId: string;
  onClose: () => void;
};

function DetailRow({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 border-b border-border py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{value}</dd>
    </div>
  );
}

export default function WorkflowDetailsDialog({
  workflowId,
  onClose,
}: WorkflowDetailsDialogProps) {
  const workflowQuery = useApprovalWorkflow(workflowId);
  const departmentsQuery = useDepartments();
  const employeesQuery = useEmployees();

  const workflow = workflowQuery.data;
  const department = (departmentsQuery.data ?? []).find(
    (item) => item.id === workflow?.departmentId,
  );
  const employeeById = new Map(
    (employeesQuery.data ?? []).map((employee) => [employee.id, employee]),
  );

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Workflow details</DialogTitle>
          <DialogDescription>
            Review the workflow configuration, ordered approvers, and
            read-only audit history.
          </DialogDescription>
        </DialogHeader>

        {workflowQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading workflow...
          </div>
        ) : workflowQuery.isError || !workflow ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load the workflow</p>
            <p className="text-sm text-muted-foreground">
              {getApprovalsErrorMessage(
                workflowQuery.error,
                "An unexpected error occurred.",
              )}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void workflowQuery.refetch()}
              className="h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            <dl>
              <DetailRow label="Workflow name" value={workflow.name} />
              <DetailRow
                label="Department"
                value={
                  department
                    ? `${department.code} — ${department.name}`
                    : workflow.departmentId
                }
              />
              <DetailRow
                label="Status"
                value={<StatusBadge isActive={workflow.isActive} />}
              />
              <DetailRow
                label="Created"
                value={formatDateTime(workflow.createdAtUtc)}
              />
              <DetailRow
                label="Last updated"
                value={formatDateTime(workflow.updatedAtUtc)}
              />
            </dl>

            <div className="rounded-xl border border-border">
              <div className="border-b border-border p-4">
                <h3 className="font-semibold">Ordered approvers</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Requisitions move through these steps in sequence.
                </p>
              </div>

              {workflow.steps.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  This workflow has no approvers.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                      <tr>
                        <th
                          scope="col"
                          className="whitespace-nowrap px-4 py-3 font-medium"
                        >
                          Sequence
                        </th>
                        <th scope="col" className="px-4 py-3 font-medium">
                          Approver
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {[...workflow.steps]
                        .sort(
                          (left, right) =>
                            left.sequenceOrder - right.sequenceOrder,
                        )
                        .map((step) => {
                          const employee = employeeById.get(
                            step.approverEmployeeId,
                          );

                          return (
                            <tr key={step.id} className="hover:bg-muted/30">
                              <td className="whitespace-nowrap px-4 py-3 font-medium">
                                {step.sequenceOrder}
                              </td>
                              <td className="px-4 py-3">
                                {employee ? (
                                  <>
                                    <span className="block font-medium">
                                      {getEmployeeOptionLabel(employee)}
                                    </span>
                                    {!employee.isActive && (
                                      <span className="mt-0.5 block text-xs text-destructive">
                                        Inactive employee — replace before
                                        activation.
                                      </span>
                                    )}
                                  </>
                                ) : (
                                  <span
                                    className="font-mono text-xs text-muted-foreground"
                                    title={step.approverEmployeeId}
                                  >
                                    {step.approverEmployeeId}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-border">
              <div className="border-b border-border p-4">
                <h3 className="font-semibold">Audit history</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Every workflow change is recorded automatically.
                </p>
              </div>

              <ApprovalAuditHistory
                workflowId={workflow.id}
                employees={employeesQuery.data}
              />
            </div>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 px-4"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
