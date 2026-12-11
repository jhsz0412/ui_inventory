import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Clock3,
  LoaderCircle,
  Lock,
  XCircle,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";

import ApprovalAuditHistory from "@/features/approvals/components/ApprovalAuditHistory";
import ApprovalDecisionDialog, {
  type ApprovalDecision,
} from "@/features/approvals/components/ApprovalDecisionDialog";
import ApprovalStepStatusBadge from "@/features/approvals/components/ApprovalStepStatusBadge";
import {
  useRequisitionApproval,
  useRequisitionApprovalAudit,
} from "@/features/approvals/hooks/use-approvals";
import { APPROVAL_PERMISSIONS } from "@/features/approvals/permissions";
import {
  getApprovalsErrorMessage,
  getEmployeeOptionLabel,
  getEmployeeReference,
} from "@/features/approvals/utils/approval-utils";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { useDepartments } from "@/features/organization/departments/hooks/use-departments";
import { useEmployees } from "@/features/organization/employees/hooks/use-employees";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import RequisitionStatusBadge from "@/features/requisitions/components/RequisitionStatusBadge";
import { useRequisition } from "@/features/requisitions/hooks/use-requisitions";
import { REQUISITION_PERMISSIONS } from "@/features/requisitions/permissions";
import { ApiError } from "@/services/api-error";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ApprovalDetailsPage() {
  const { requisitionId } = useParams<{ requisitionId: string }>();
  const { user } = useAuth();
  const { hasPermission } = usePermissions();
  const canReadInbox = hasPermission(APPROVAL_PERMISSIONS.inboxRead);
  const canReadRequisition = hasPermission(REQUISITION_PERMISSIONS.read);
  const canRead = canReadInbox && canReadRequisition;

  const approvalQuery = useRequisitionApproval(
    requisitionId ?? null,
    canRead,
  );
  const requisitionQuery = useRequisition(requisitionId ?? null);
  const auditQuery = useRequisitionApprovalAudit(
    requisitionId ?? null,
    canRead,
  );
  const departmentsQuery = useDepartments();
  const employeesQuery = useEmployees();

  const [decision, setDecision] = useState<ApprovalDecision | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const approval = approvalQuery.data;
  const requisition = requisitionQuery.data;

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  const orderedSteps = useMemo(
    () =>
      [...(approval?.steps ?? [])].sort(
        (left, right) => left.sequenceOrder - right.sequenceOrder,
      ),
    [approval?.steps],
  );

  const employeeById = useMemo(
    () =>
      new Map(
        (employeesQuery.data ?? []).map((employee) => [
          employee.id,
          employee,
        ]),
      ),
    [employeesQuery.data],
  );

  if (!canRead) {
    return (
      <section className="space-y-6">
        <Link
          to="/approvals/inbox"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to approval inbox
        </Link>
        <div className="flex flex-col items-center rounded-xl border border-border bg-card p-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-medium">
            You do not have permission to view approval details
          </p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            This page requires the approvals.inbox.read and requisitions.read
            permissions. Ask an administrator to grant the missing permission.
          </p>
        </div>
      </section>
    );
  }

  if (approvalQuery.isPending) {
    return (
      <section className="space-y-6">
        <Link
          to="/approvals/inbox"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to approval inbox
        </Link>
        <div
          role="status"
          className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card p-12 text-sm text-muted-foreground"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Loading approval details...
        </div>
      </section>
    );
  }

  if (approvalQuery.isError || !approval) {
    const notFound =
      approvalQuery.error instanceof ApiError &&
      approvalQuery.error.status === 404;

    return (
      <section className="space-y-6">
        <Link
          to="/approvals/inbox"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to approval inbox
        </Link>
        <div className="rounded-xl border border-border bg-card p-10 text-center">
          <p className="font-medium">
            {notFound
              ? "Approval has not started for this requisition"
              : "Unable to load approval details"}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {notFound
              ? "A requisition only has approval progress after it is submitted and an active department workflow is applied."
              : getApprovalsErrorMessage(
                  approvalQuery.error,
                  "An unexpected error occurred.",
                )}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {!notFound && (
              <Button
                type="button"
                variant="outline"
                onClick={() => void approvalQuery.refetch()}
                className="h-10 px-4"
              >
                Try again
              </Button>
            )}
            {requisitionId && (
              <Link
                to={`/requisitions/${requisitionId}`}
                className={buttonVariants({
                  variant: "outline",
                  className: "h-10 px-4",
                })}
              >
                Open requisition
              </Link>
            )}
          </div>
        </div>
      </section>
    );
  }

  if (requisitionQuery.isPending) {
    return (
      <section className="space-y-6">
        <Link
          to="/approvals/inbox"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to approval inbox
        </Link>
        <div
          role="status"
          className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card p-12 text-sm text-muted-foreground"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Loading requisition details...
        </div>
      </section>
    );
  }

  if (requisitionQuery.isError || !requisition) {
    return (
      <section className="space-y-6">
        <Link
          to="/approvals/inbox"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to approval inbox
        </Link>
        <div className="rounded-xl border border-border bg-card p-10 text-center">
          <p className="font-medium">Unable to load the requisition</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {getApprovalsErrorMessage(
              requisitionQuery.error,
              "An unexpected error occurred.",
            )}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void requisitionQuery.refetch()}
            className="mt-4 h-10 px-4"
          >
            Try again
          </Button>
        </div>
      </section>
    );
  }

  const department = (departmentsQuery.data ?? []).find(
    (item) => item.id === requisition.departmentId,
  );
  const requester = getEmployeeReference(
    employeesQuery.data,
    requisition.requestedByEmployeeId,
  );
  const currentStep = orderedSteps.find(
    (step) =>
      step.status === 1 &&
      step.approverEmployeeId === approval.currentApproverEmployeeId,
  );
  const currentApprover = currentStep
    ? employeeById.get(currentStep.approverEmployeeId)
    : undefined;

  const isCurrentApprover = Boolean(
    user?.employeeId &&
      approval.currentApproverEmployeeId === user.employeeId,
  );
  const isRequester = Boolean(
    user?.employeeId &&
      requisition.requestedByEmployeeId === user.employeeId,
  );
  const isSubmitted = requisition.status === "Submitted";
  const canDecide =
    isCurrentApprover &&
    !isRequester &&
    isSubmitted &&
    !approval.isCompleted &&
    !approval.isRejected;
  const canApprove =
    canDecide && hasPermission(REQUISITION_PERMISSIONS.approve);
  const canReject =
    canDecide && hasPermission(REQUISITION_PERMISSIONS.reject);
  const missingDecisionPermission =
    canDecide && (!canApprove || !canReject);

  return (
    <section className="space-y-6">
      <div>
        <Link
          to="/approvals/inbox"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to approval inbox
        </Link>
      </div>

      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">APPROVAL DETAILS</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">
              {requisition.requisitionNumber}
            </h1>
            <RequisitionStatusBadge status={requisition.status} />
          </div>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            {requisition.purpose}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to={`/requisitions/${requisition.id}`}
            className={buttonVariants({
              variant: "outline",
              className: "h-10 px-4",
            })}
          >
            Open requisition
          </Link>

          {canApprove && (
            <Button
              type="button"
              onClick={() => setDecision("approve")}
              className="h-10 px-4"
            >
              <CheckCircle2 className="size-4" aria-hidden="true" />
              Approve
            </Button>
          )}

          {canReject && (
            <Button
              type="button"
              variant="destructive"
              onClick={() => setDecision("reject")}
              className="h-10 px-4"
            >
              <XCircle className="size-4" aria-hidden="true" />
              Reject
            </Button>
          )}
        </div>
      </div>

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{successMessage}</span>
        </div>
      )}

      {missingDecisionPermission && (
        <div
          role="status"
          className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-400"
        >
          You are the current assigned approver, but your role does not include
          both requisitions.approve and requisitions.reject permissions. Ask an
          administrator to grant the missing decision permission.
        </div>
      )}

      {!isCurrentApprover &&
        !approval.isCompleted &&
        !approval.isRejected &&
        isSubmitted && (
          <div className="rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
            This requisition is waiting for{" "}
            {currentApprover
              ? getEmployeeOptionLabel(currentApprover)
              : "the current assigned approver"}
            . Only the current approver can record a decision.
          </div>
        )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Department
          </p>
          <p className="mt-1 font-semibold">
            {department ? department.name : requisition.departmentId}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Requester
          </p>
          <p className="mt-1 font-semibold">
            {requester ? requester.name : requisition.requestedByEmployeeId}
          </p>
          {requester && (
            <p className="mt-0.5 font-mono text-xs text-muted-foreground">
              {requester.employeeNumber}
            </p>
          )}
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Requested
          </p>
          <p className="mt-1 font-semibold">
            {formatDateTime(requisition.requestedAtUtc)}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Approval progress
          </p>
          <p className="mt-1 font-semibold">
            {approval.isCompleted
              ? "Completed"
              : approval.isRejected
                ? "Rejected"
                : currentStep
                  ? `Step ${currentStep.sequenceOrder} of ${orderedSteps.length}`
                  : `${orderedSteps.length} step${
                      orderedSteps.length === 1 ? "" : "s"
                    }`}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Started {formatDateTime(approval.startedAtUtc)}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border p-4">
          <h2 className="font-semibold">Approval progress</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {approval.isRejected
              ? "This approval was rejected and the sequence stopped."
              : approval.isCompleted
                ? "Every approval step has been completed."
                : currentStep
                  ? `Waiting for step ${currentStep.sequenceOrder} of ${orderedSteps.length}.`
                  : "Approval is in progress."}
          </p>
        </div>

        {orderedSteps.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No approval steps have been recorded.
          </div>
        ) : (
          <ol className="p-4 sm:p-5">
            {orderedSteps.map((step, index) => {
              const employee = employeeById.get(step.approverEmployeeId);
              const isCurrent =
                step.status === 1 &&
                step.approverEmployeeId ===
                  approval.currentApproverEmployeeId &&
                !approval.isCompleted &&
                !approval.isRejected;
              const isRemaining = step.status === 1 && !isCurrent;
              const isLast = index === orderedSteps.length - 1;

              return (
                <li
                  key={step.id}
                  className={cn(
                    "relative flex gap-4 pb-6 last:pb-0",
                    isRemaining && "opacity-80",
                  )}
                >
                  {!isLast && (
                    <span
                      className="absolute left-4 top-9 h-[calc(100%-1.25rem)] w-px bg-border"
                      aria-hidden="true"
                    />
                  )}

                  <span
                    className={cn(
                      "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full",
                      step.status === 2 &&
                        "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
                      step.status === 3 && "bg-destructive/10 text-destructive",
                      step.status === 4 &&
                        "bg-muted text-muted-foreground",
                      isCurrent && "bg-primary text-primary-foreground",
                      isRemaining && "bg-muted text-muted-foreground",
                    )}
                  >
                    {step.status === 2 ? (
                      <CheckCircle2 className="size-4" aria-hidden="true" />
                    ) : step.status === 3 ? (
                      <XCircle className="size-4" aria-hidden="true" />
                    ) : isCurrent ? (
                      <Clock3 className="size-4" aria-hidden="true" />
                    ) : (
                      <Circle className="size-4" aria-hidden="true" />
                    )}
                  </span>

                  <div
                    className={cn(
                      "min-w-0 flex-1 rounded-lg border border-transparent p-3",
                      isCurrent &&
                        "border-primary/30 bg-primary/5",
                      step.status === 3 &&
                        "border-destructive/30 bg-destructive/5",
                    )}
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="font-medium">
                          Step {step.sequenceOrder}:{" "}
                          {employee
                            ? getEmployeeOptionLabel(employee)
                            : step.approverEmployeeId}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {step.actedAtUtc
                            ? `Decision recorded ${formatDateTime(
                                step.actedAtUtc,
                              )}`
                            : isCurrent
                              ? "Awaiting your decision"
                              : isRemaining
                                ? "Awaiting an earlier approval step"
                                : "No decision recorded"}
                        </p>
                      </div>

                      <ApprovalStepStatusBadge
                        status={step.status}
                        isCurrent={isCurrent}
                        isRemaining={isRemaining}
                      />
                    </div>

                    {step.comments && (
                      <div className="mt-3 rounded-md border border-border bg-background p-3">
                        <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                          Comments
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-sm">
                          {step.comments}
                        </p>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border p-4">
          <h2 className="font-semibold">Approval audit history</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            A read-only record of every approval action for this requisition.
          </p>
        </div>

        <ApprovalAuditHistory
          requisitionId={requisition.id}
          employees={employeesQuery.data}
        />
      </div>

      {decision && (
        <ApprovalDecisionDialog
          requisitionId={requisition.id}
          requisitionNumber={requisition.requisitionNumber}
          decision={decision}
          onClose={() => setDecision(null)}
          onSuccess={(message) => {
            setDecision(null);
            setSuccessMessage(message);
            void auditQuery.refetch();
          }}
        />
      )}
    </section>
  );
}
