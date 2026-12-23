import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  CircleOff,
  Eye,
  LoaderCircle,
  Lock,
  Pencil,
  Plus,
  Power,
  Workflow,
} from "lucide-react";

import WorkflowDetailsDialog from "@/features/approvals/components/WorkflowDetailsDialog";
import WorkflowForm from "@/features/approvals/components/WorkflowForm";
import WorkflowStatusDialog from "@/features/approvals/components/WorkflowStatusDialog";
import {
  ApprovalSummaryCard,
  ApprovalTypeBadge,
  ApprovalWorkspaceHeader,
} from "@/features/approvals/components/ApprovalWorkspace";
import {
  useApprovalWorkflowDepartments,
  useApprovalWorkflowsByDepartments,
} from "@/features/approvals/hooks/use-approvals";
import { APPROVAL_PERMISSIONS } from "@/features/approvals/permissions";
import type {
  ApprovalType,
  ApprovalWorkflow,
} from "@/features/approvals/types/approval";
import {
  APPROVAL_TYPE_OPTIONS,
  getApprovalsErrorMessage,
  getApprovalTypeLabel,
} from "@/features/approvals/utils/approval-utils";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

const ALL_DEPARTMENTS = "all";

export default function ApprovalWorkflowsPage() {
  const { hasPermission } = usePermissions();
  const canRead = hasPermission(APPROVAL_PERMISSIONS.workflowsRead);

  const [selectedDepartmentId, setSelectedDepartmentId] = useState(
    ALL_DEPARTMENTS,
  );
  const [selectedApprovalType, setSelectedApprovalType] = useState<
    ApprovalType | "all"
  >("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editWorkflowId, setEditWorkflowId] = useState<string | null>(null);
  const [detailsWorkflowId, setDetailsWorkflowId] = useState<string | null>(
    null,
  );
  const [statusWorkflow, setStatusWorkflow] = useState<ApprovalWorkflow | null>(
    null,
  );
  const [successMessage, setSuccessMessage] = useState("");

  const departmentsQuery = useApprovalWorkflowDepartments(canRead);
  const departments = useMemo(
    () => departmentsQuery.data ?? [],
    [departmentsQuery.data],
  );
  // The API returns every department only for organization-wide readers
  // (System Administrator/global read and the processing department). A
  // department-scoped user receives only their own department.
  const canViewAllDepartments = departments.length > 1;
  const departmentById = useMemo(
    () => new Map(departments.map((department) => [department.id, department])),
    [departments],
  );

  const fallbackDepartmentId = canViewAllDepartments
    ? ALL_DEPARTMENTS
    : (departments[0]?.id ?? "");
  const effectiveDepartmentId =
    selectedDepartmentId === ALL_DEPARTMENTS ||
    !departmentById.has(selectedDepartmentId)
      ? fallbackDepartmentId
      : selectedDepartmentId;
  const isAllDepartments = effectiveDepartmentId === ALL_DEPARTMENTS;
  const selectedDepartment = isAllDepartments
    ? undefined
    : departmentById.get(effectiveDepartmentId);
  const workflowDepartmentIds = useMemo(
    () =>
      isAllDepartments
        ? departments.map((department) => department.id)
        : effectiveDepartmentId
          ? [effectiveDepartmentId]
          : [],
    [departments, effectiveDepartmentId, isAllDepartments],
  );
  const canManage = isAllDepartments
    ? departments.some((department) => department.canManage)
    : selectedDepartment?.canManage === true;
  const canCreate = isAllDepartments
    ? departments.some(
        (department) => department.canManage && department.isActive,
      )
    : selectedDepartment?.canManage === true && selectedDepartment.isActive;

  const workflowsQuery = useApprovalWorkflowsByDepartments(
    workflowDepartmentIds,
    selectedApprovalType === "all" ? null : selectedApprovalType,
    canRead,
  );
  const workflows = useMemo(
    () => workflowsQuery.data ?? [],
    [workflowsQuery.data],
  );

  const activeCount = workflows.filter((workflow) => workflow.isActive).length;
  const inactiveCount = workflows.length - activeCount;
  const summaryUnavailable =
    !effectiveDepartmentId ||
    workflowsQuery.isPending ||
    workflowsQuery.isError;

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  const editWorkflow = workflows.find(
    (workflow) => workflow.id === editWorkflowId,
  );
  const loadErrorMessage = workflowsQuery.isError
    ? getApprovalsErrorMessage(
        workflowsQuery.error,
        "Unable to load approval workflows.",
      )
    : "";

  function handleCreateSuccess(workflow: ApprovalWorkflow) {
    setIsCreateOpen(false);
    setSelectedDepartmentId(workflow.departmentId);

    // Creation activates the workflow, so the message says so explicitly.
    setSuccessMessage(
      `${getApprovalTypeLabel(
        workflow.approvalType,
      )} approval workflow created and activated successfully.`,
    );
  }

  function handleEditSuccess(workflow: ApprovalWorkflow) {
    setEditWorkflowId(null);
    setSuccessMessage(
      `${getApprovalTypeLabel(
        workflow.approvalType,
      )} approval workflow updated successfully.`,
    );
  }

  function handleStatusSuccess(isActive: boolean) {
    const typeLabel = statusWorkflow
      ? getApprovalTypeLabel(statusWorkflow.approvalType)
      : "Approval";

    setStatusWorkflow(null);
    setSuccessMessage(
      isActive
        ? `${typeLabel} approval workflow activated successfully.`
        : `${typeLabel} approval workflow deactivated successfully.`,
    );
  }

  if (!canRead) {
    return (
      <section className="space-y-6">
        <div>
          <p className="text-sm font-medium text-primary">APPROVALS</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Approval Workflows
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Configure the ordered approver chain requisitions and PPMPs must
            pass through, per department and approval type.
          </p>
        </div>

        <div className="flex flex-col items-center rounded-xl border border-border bg-card p-12 text-center shadow-sm">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-medium">
            You do not have permission to view approval workflows
          </p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Ask an administrator to grant the approvals.workflows.read
            permission to access this page.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <ApprovalWorkspaceHeader
        title="Approval Workflows"
        description="Configure the ordered approver chain requisitions and PPMPs must pass through, per department and approval type."
        onRefresh={() => void workflowsQuery.refetch()}
        isFetching={workflowsQuery.isFetching}
        refreshDisabled={!effectiveDepartmentId || workflowsQuery.isPending}
        actions={
          canManage && (
            <Button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              disabled={!canCreate}
              className="h-10 px-4"
            >
              <Plus className="size-4" aria-hidden="true" />
              Create workflow
            </Button>
          )
        }
      />

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <ApprovalSummaryCard
          label="Workflows"
          value={summaryUnavailable ? "—" : String(workflows.length)}
          hint="Matching the selected filters"
          icon={Workflow}
        />
        <ApprovalSummaryCard
          label="Active"
          value={summaryUnavailable ? "—" : String(activeCount)}
          hint="Currently governing new approvals"
          icon={CheckCircle2}
          valueClassName="text-emerald-700 dark:text-emerald-400"
        />
        <ApprovalSummaryCard
          label="Inactive"
          value={summaryUnavailable ? "—" : String(inactiveCount)}
          hint="Available to edit or reactivate"
          icon={CircleOff}
          valueClassName="text-muted-foreground"
        />
      </div>

      <div className="rounded-xl border border-border bg-card shadow-sm">
        <div className="border-b border-border p-4">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <h2 className="font-semibold">
                {isAllDepartments
                  ? "All departments approval workflows"
                  : selectedDepartment
                    ? `${selectedDepartment.name} approval workflows`
                    : "Approval workflows"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {!effectiveDepartmentId
                  ? "Select a department to load its workflows."
                  : workflowsQuery.isPending
                    ? "Loading workflows..."
                    : `${workflows.length} workflow${
                        workflows.length === 1 ? "" : "s"
                      }`}
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:w-[34rem]">
              <div>
                <label
                  htmlFor="workflow-department-filter"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
                >
                  Department
                </label>
                <select
                  id="workflow-department-filter"
                  aria-label="Select department"
                  value={effectiveDepartmentId}
                  onChange={(event) => {
                    setSelectedDepartmentId(event.target.value);
                    setEditWorkflowId(null);
                    setDetailsWorkflowId(null);
                  }}
                  disabled={
                    departmentsQuery.isPending || departmentsQuery.isError
                  }
                  className={selectClassName}
                >
                  {departments.length === 0 && (
                    <option value="">No departments available</option>
                  )}
                  {canViewAllDepartments && (
                    <option value={ALL_DEPARTMENTS}>All departments</option>
                  )}
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.code ? `${department.code} — ` : ""}
                      {department.name}
                      {!department.isActive ? " (Inactive)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="workflow-approval-type-filter"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
                >
                  Approval type
                </label>
                <select
                  id="workflow-approval-type-filter"
                  aria-label="Select approval type"
                  value={selectedApprovalType}
                  onChange={(event) => {
                    const value = event.target.value;

                    setSelectedApprovalType(
                      value === "all" ? "all" : (Number(value) as ApprovalType),
                    );
                    setEditWorkflowId(null);
                    setDetailsWorkflowId(null);
                  }}
                  className={selectClassName}
                >
                  <option value="all">All approval types</option>
                  {APPROVAL_TYPE_OPTIONS.map((approvalType) => (
                    <option key={approvalType} value={String(approvalType)}>
                      {getApprovalTypeLabel(approvalType)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {departmentsQuery.isError && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {getApprovalsErrorMessage(
                departmentsQuery.error,
                "Unable to load departments.",
              )}
            </p>
          )}

          {!departmentsQuery.isPending &&
            !departmentsQuery.isError &&
            departments.length === 0 && (
              <p className="mt-3 text-sm text-muted-foreground">
                No departments are available. Create a department before
                configuring approval workflows.
              </p>
            )}
        </div>

        {!effectiveDepartmentId ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Workflow className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">Select a department</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Choose a department above to view its approval workflows.
            </p>
          </div>
        ) : workflowsQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading workflows...
          </div>
        ) : workflowsQuery.isError ? (
          <div className="flex flex-col items-center p-8 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <Workflow className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">Unable to load workflows</p>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void workflowsQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : workflows.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Workflow className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {isAllDepartments
                ? "No approval workflows found"
                : "No workflows for this department"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Create an approval workflow with at least one approver. A
              department can have one active workflow per approval type, so
              requisition and PPMP approval can both be active.
            </p>
            {canManage && (
              <Button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                disabled={!canCreate}
                className="mt-4 h-10 px-4"
              >
                <Plus className="size-4" aria-hidden="true" />
                Create workflow
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Workflow
                  </th>
                  {isAllDepartments && (
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      Department
                    </th>
                  )}
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Approvers
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Last updated
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 text-right font-medium"
                  >
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {workflows.map((workflow) => {
                  const workflowDepartment = departmentById.get(
                    workflow.departmentId,
                  );
                  const canManageWorkflow =
                    workflowDepartment?.canManage === true;
                  const approverNames = [...workflow.steps]
                    .sort(
                      (left, right) => left.sequenceOrder - right.sequenceOrder,
                    )
                    .map((step) => step.approverEmployeeName ?? "Unassigned")
                    .join(" · ");

                  return (
                    <tr
                      key={workflow.id}
                      className="align-top hover:bg-muted/30"
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold">{workflow.name}</p>
                        <div className="mt-1.5">
                          <ApprovalTypeBadge
                            approvalType={workflow.approvalType}
                          />
                        </div>
                      </td>
                      {isAllDepartments && (
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {workflowDepartment?.name ?? "—"}
                        </td>
                      )}
                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge isActive={workflow.isActive} />
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium tabular-nums">
                          {workflow.steps.length}{" "}
                          {workflow.steps.length === 1 ? "step" : "steps"}
                        </p>
                        {approverNames && (
                          <p
                            className="mt-1 max-w-[18rem] truncate text-xs text-muted-foreground"
                            title={approverNames}
                          >
                            {approverNames}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {formatDateTime(workflow.updatedAtUtc)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setDetailsWorkflowId(workflow.id)}
                            aria-label={`View details for ${workflow.name}`}
                            title="View details and audit history"
                            className="text-muted-foreground"
                          >
                            <Eye className="size-4" aria-hidden="true" />
                          </Button>

                          {canManageWorkflow && !workflow.isActive && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setEditWorkflowId(workflow.id)}
                              aria-label={`Edit ${workflow.name}`}
                              title="Edit workflow"
                              className="text-muted-foreground"
                            >
                              <Pencil className="size-4" aria-hidden="true" />
                            </Button>
                          )}

                          {canManageWorkflow && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setStatusWorkflow(workflow)}
                              aria-label={
                                workflow.isActive
                                  ? `Deactivate ${workflow.name}`
                                  : `Activate ${workflow.name}`
                              }
                              title={
                                workflow.isActive
                                  ? "Deactivate workflow"
                                  : "Activate workflow"
                              }
                              className={cn(
                                workflow.isActive
                                  ? "text-amber-700 hover:bg-amber-500/10 hover:text-amber-700 dark:text-amber-400"
                                  : "text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400",
                              )}
                            >
                              <Power className="size-4" aria-hidden="true" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isCreateOpen && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setIsCreateOpen(false);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create approval workflow</DialogTitle>
              <DialogDescription>
                Choose the approval type and department, name the workflow, and
                add approvers in the order they should review records. Saving
                activates the workflow immediately.
              </DialogDescription>
            </DialogHeader>

            <WorkflowForm
              departments={departments}
              defaultDepartmentId={
                isAllDepartments ? undefined : effectiveDepartmentId
              }
              defaultApprovalType={
                selectedApprovalType === "all"
                  ? undefined
                  : selectedApprovalType
              }
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={handleCreateSuccess}
            />
          </DialogContent>
        </Dialog>
      )}

      {editWorkflowId && editWorkflow && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setEditWorkflowId(null);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit approval workflow</DialogTitle>
              <DialogDescription>
                Update the workflow name or approver order. Only inactive
                workflows can be edited.
              </DialogDescription>
            </DialogHeader>

            <WorkflowForm
              departments={departments}
              workflow={editWorkflow}
              onCancel={() => setEditWorkflowId(null)}
              onSuccess={handleEditSuccess}
            />
          </DialogContent>
        </Dialog>
      )}

      {detailsWorkflowId && (
        <WorkflowDetailsDialog
          workflowId={detailsWorkflowId}
          onClose={() => setDetailsWorkflowId(null)}
        />
      )}

      {statusWorkflow && (
        <WorkflowStatusDialog
          workflow={statusWorkflow}
          onClose={() => setStatusWorkflow(null)}
          onSuccess={handleStatusSuccess}
        />
      )}
    </section>
  );
}
