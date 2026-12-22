import { useMemo, useState, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Download,
  LoaderCircle,
  Pencil,
  Plus,
  Send,
  Trash2,
  TrendingUp,
  Undo2,
  XCircle,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";

import { exportPpmp } from "@/features/planning/api/planning-spreadsheet-api";
import AddPpmpItemForm from "@/features/planning/components/AddPpmpItemForm";
import EditPpmpForm from "@/features/planning/components/EditPpmpForm";
import EditPpmpItemForm from "@/features/planning/components/EditPpmpItemForm";
import PpmpApprovalDialog, {
  type PpmpWorkflowAction,
} from "@/features/planning/components/PpmpApprovalDialog";
import PpmpStatusBadge from "@/features/planning/components/PpmpStatusBadge";
import RemovePpmpItemDialog from "@/features/planning/components/RemovePpmpItemDialog";
import { useFiscalYears } from "@/features/planning/hooks/use-fiscal-years";
import { usePpmp } from "@/features/planning/hooks/use-ppmps";
import { PLANNING_PERMISSIONS } from "@/features/planning/shared/permissions";
import {
  formatAmount,
  formatDateOnly,
  formatQuantity,
} from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import type {
  PpmpApprovalAction,
  PpmpItem,
  PpmpStatus,
} from "@/features/planning/types/ppmp";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { usePpmpApproval } from "@/features/approvals/hooks/use-approvals";
import { useDepartments } from "@/features/organization/departments/hooks/use-departments";
import StatCard from "@/features/organization/shared/components/StatCard";
import { ApiError } from "@/services/api-error";
import { saveBlobAsFile } from "@/lib/download-file";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const approvalActionLabels: Record<PpmpApprovalAction, string> = {
  Created: "Created",
  Updated: "Details updated",
  ItemAdded: "Item added",
  ItemUpdated: "Item updated",
  ItemRemoved: "Item removed",
  Submitted: "Submitted",
  ReturnedForRevision: "Returned for revision",
  Approved: "Approved",
  Rejected: "Rejected",
};

const workflowSuccessMessages: Record<PpmpWorkflowAction, string> = {
  submit: "PPMP submitted for approval.",
  approve: "PPMP approved successfully.",
  return: "PPMP returned for revision.",
  reject: "PPMP rejected.",
};

function InfoRow({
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

export default function PpmpDetailsPage() {
  const { ppmpId } = useParams<{ ppmpId: string }>();
  const { hasPermission } = usePermissions();
  const { user } = useAuth();
  const ppmpQuery = usePpmp(ppmpId ?? null);
  const fiscalYearsQuery = useFiscalYears();
  const departmentsQuery = useDepartments();

  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [isEditPpmpOpen, setIsEditPpmpOpen] = useState(false);
  const [editItem, setEditItem] = useState<PpmpItem | null>(null);
  const [removeItem, setRemoveItem] = useState<PpmpItem | null>(null);
  const [workflowAction, setWorkflowAction] =
    useState<PpmpWorkflowAction | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const ppmp = ppmpQuery.data;
  const exportMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: PpmpStatus }) => exportPpmp(id, status),
    onSuccess: ({ blob, fileName }) => saveBlobAsFile(blob, fileName),
  });

  // The approval chain is only meaningful while a PPMP is waiting for a
  // decision. Loading it lets the screen show who must act and prevents an
  // approver who already decided from seeing the button again.
  const approvalQuery = usePpmpApproval(
    ppmpId ?? null,
    ppmp?.status === "Submitted",
  );

  const fiscalYear = useMemo(
    () =>
      (fiscalYearsQuery.data ?? []).find(
        (item) => item.id === ppmp?.fiscalYearId,
      ),
    [fiscalYearsQuery.data, ppmp?.fiscalYearId],
  );

  const department = useMemo(
    () =>
      (departmentsQuery.data ?? []).find(
        (item) => item.id === ppmp?.departmentId,
      ),
    [departmentsQuery.data, ppmp?.departmentId],
  );

  const canUpdate = hasPermission(PLANNING_PERMISSIONS.ppmpUpdate);
  const canSubmit = hasPermission(PLANNING_PERMISSIONS.ppmpSubmit);
  const canApprove = hasPermission(PLANNING_PERMISSIONS.ppmpApprove);
  const canReturn = hasPermission(PLANNING_PERMISSIONS.ppmpReturn);
  const canReject = hasPermission(PLANNING_PERMISSIONS.ppmpReject);
  const canViewUtilization = hasPermission(
    PLANNING_PERMISSIONS.utilizationRead,
  );

  if (ppmpQuery.isPending) {
    return (
      <section className="space-y-6">
        <Link
          to="/planning/ppmps"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to PPMPS
        </Link>
        <div
          role="status"
          className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card p-12 text-sm text-muted-foreground"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Loading PPMP details...
        </div>
      </section>
    );
  }

  if (ppmpQuery.isError || !ppmp) {
    const notFound =
      ppmpQuery.error instanceof ApiError && ppmpQuery.error.status === 404;

    return (
      <section className="space-y-6">
        <Link
          to="/planning/ppmps"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to PPMPS
        </Link>
        <div className="rounded-xl border border-border bg-card p-10 text-center">
          <p className="font-medium">
            {notFound ? "PPMP not found" : "Unable to load the PPMP"}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {notFound
              ? "This PPMP may have been removed or you may not have access to it."
              : getApiErrorMessage(
                  ppmpQuery.error,
                  "An unexpected error occurred.",
                )}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {!notFound && (
              <Button
                type="button"
                variant="outline"
                onClick={() => void ppmpQuery.refetch()}
                className="h-10 px-4"
              >
                Try again
              </Button>
            )}
            <Link
              to="/planning/ppmps"
              className="inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-medium hover:bg-muted"
            >
              Back to list
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const isEditable =
    ppmp.status === "Draft" || ppmp.status === "ReturnedForRevision";

  const approval = approvalQuery.data;
  const isRequester = Boolean(
    user?.employeeId && ppmp.createdByEmployeeId === user.employeeId,
  );
  const isCurrentApprover = Boolean(
    user?.employeeId &&
      approval?.currentApproverEmployeeId === user.employeeId,
  );
  const approvalOpen = Boolean(
    approval &&
      !approval.isCompleted &&
      !approval.isRejected &&
      !approval.isCancelled,
  );
  // Only the employee whose turn it is may decide, and never the requester.
  const canDecide =
    isCurrentApprover &&
    !isRequester &&
    approvalOpen &&
    ppmp.status === "Submitted";

  const showSubmit = isEditable && canSubmit && ppmp.items.length > 0;
  const showApprove = canDecide && canApprove;
  const showReturn =
    (ppmp.status === "Submitted" || ppmp.status === "Approved") && canReturn;
  const showReject = canDecide && canReject;

  const approvedStepCount =
    approval?.steps.filter((step) => step.status === 2).length ?? 0;

  function showSuccess(message: string) {
    setSuccessMessage(message);
    window.setTimeout(() => setSuccessMessage(""), 4000);
  }

  return (
    <section className="space-y-6">
      <div>
        <Link
          to="/planning/ppmps"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to PPMPS
        </Link>
      </div>

      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">PPMP</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{ppmp.code}</h1>
            <PpmpStatusBadge status={ppmp.status} />
          </div>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            {ppmp.description || "No description provided."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {hasPermission(PLANNING_PERMISSIONS.ppmpRead) && (
            <Button
              type="button"
              variant="outline"
              disabled={exportMutation.isPending}
              onClick={() => exportMutation.mutate({ id: ppmp.id, status: ppmp.status })}
              className="h-10 px-4"
            >
              <Download className="size-4" aria-hidden="true" />
              {exportMutation.isPending ? "Exporting..." : "Export"}
            </Button>
          )}
          {ppmp.status === "Approved" && canViewUtilization && (
            <Link
              to={`/planning/ppmps/${ppmp.id}/utilization`}
              className={buttonVariants({
                variant: "outline",
                className: "h-10 px-4",
              })}
            >
              <TrendingUp className="size-4" aria-hidden="true" />
              View utilization
            </Link>
          )}

          {isEditable && canUpdate && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsEditPpmpOpen(true)}
              className="h-10 px-4"
            >
              <Pencil className="size-4" aria-hidden="true" />
              Edit PPMP
            </Button>
          )}

          {isEditable && canUpdate && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddItemOpen(true)}
              className="h-10 px-4"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add item
            </Button>
          )}

          {showSubmit && (
            <Button
              type="button"
              onClick={() => setWorkflowAction("submit")}
              className="h-10 px-4"
            >
              <Send className="size-4" aria-hidden="true" />
              Submit
            </Button>
          )}

          {showApprove && (
            <Button
              type="button"
              onClick={() => setWorkflowAction("approve")}
              className="h-10 px-4"
            >
              <CheckCircle2 className="size-4" aria-hidden="true" />
              Approve
            </Button>
          )}

          {showReturn && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setWorkflowAction("return")}
              className="h-10 px-4"
            >
              <Undo2 className="size-4" aria-hidden="true" />
              Return for revision
            </Button>
          )}

          {showReject && (
            <Button
              type="button"
              variant="destructive"
              onClick={() => setWorkflowAction("reject")}
              className="h-10 px-4"
            >
              <XCircle className="size-4" aria-hidden="true" />
              Reject
            </Button>
          )}
        </div>
      </div>

      {exportMutation.isError && (
        <p role="alert" className="rounded-md border border-destructive/30 p-3 text-sm text-destructive">
          {getApiErrorMessage(exportMutation.error, "Unable to export this PPMP.")}
        </p>
      )}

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

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total estimated budget"
          value={formatAmount(ppmp.totalEstimatedBudget)}
          icon={ClipboardList}
        />
        <StatCard
          label="PPMP items"
          value={ppmp.items.length}
          icon={ClipboardList}
        />
        <StatCard
          label="Fiscal year"
          value={fiscalYear ? fiscalYear.code : "—"}
          icon={ClipboardList}
        />
        <StatCard
          label="Department"
          value={department ? department.code : "—"}
          icon={ClipboardList}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold">PPMP information</h2>
          <dl className="mt-2">
            <InfoRow
              label="Fiscal year"
              value={
                fiscalYear
                  ? `${fiscalYear.code} — ${fiscalYear.name}`
                  : ppmp.fiscalYearId
              }
            />
            <InfoRow
              label="Department"
              value={department ? department.name : ppmp.departmentId}
            />
            <InfoRow
              label="Status"
              value={<PpmpStatusBadge status={ppmp.status} />}
            />
            {approval && (
              <>
                <InfoRow
                  label="Current approver"
                  value={approval.currentApproverEmployeeName ?? "—"}
                />
                <InfoRow
                  label="Approval progress"
                  value={`${approvedStepCount} of ${approval.steps.length} step${
                    approval.steps.length === 1 ? "" : "s"
                  } approved`}
                />
              </>
            )}
            <InfoRow
              label="Created"
              value={formatDateTime(ppmp.createdAtUtc)}
            />
            <InfoRow
              label="Last updated"
              value={formatDateTime(ppmp.updatedAtUtc)}
            />
            <InfoRow
              label="Submitted"
              value={
                ppmp.submittedAtUtc
                  ? formatDateTime(ppmp.submittedAtUtc)
                  : "Not submitted"
              }
            />
            <InfoRow
              label="Approved"
              value={
                ppmp.approvedAtUtc
                  ? formatDateTime(ppmp.approvedAtUtc)
                  : "Not approved"
              }
            />
          </dl>
        </div>

        <div className="rounded-xl border border-border bg-card p-5">
          <h2 className="font-semibold">Planning context</h2>
          <dl className="mt-2">
            <InfoRow
              label="Fiscal year period"
              value={
                fiscalYear
                  ? `${formatDateOnly(fiscalYear.startDate)} to ${formatDateOnly(
                      fiscalYear.endDate,
                    )}`
                  : "—"
              }
            />
            <InfoRow
              label="Fiscal year status"
              value={fiscalYear ? fiscalYear.status : "—"}
            />
            <InfoRow
              label="Department status"
              value={
                department
                  ? department.isActive
                    ? "Active"
                    : "Inactive"
                  : "—"
              }
            />
            <InfoRow
              label="Item editing"
              value={
                isEditable
                  ? "Allowed (Draft or returned)"
                  : "Locked by current status"
              }
            />
          </dl>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold">PPMP items</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {formatAmount(ppmp.totalEstimatedBudget)} total estimated budget ·{" "}
              {ppmp.items.length} item{ppmp.items.length === 1 ? "" : "s"}
            </p>
          </div>

          {isEditable && canUpdate && ppmp.items.length > 0 && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsAddItemOpen(true)}
              className="h-9 px-3"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add item
            </Button>
          )}
        </div>

        {ppmp.items.length === 0 ? (
          <div className="flex flex-col items-center p-10 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ClipboardList className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">No items in this PPMP yet</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Add inventory items with planned quantities and estimated costs.
              A PPMP needs at least one item before it can be submitted.
            </p>
            {isEditable && canUpdate && (
              <Button
                type="button"
                onClick={() => setIsAddItemOpen(true)}
                className="mt-4 h-10 px-4"
              >
                <Plus className="size-4" aria-hidden="true" />
                Add first item
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Item code
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Item name
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    UOM
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Planned qty
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Est. unit cost
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Est. total cost
                  </th>
                  {ppmp.status === "Approved" && (
                    <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                      Approved qty
                    </th>
                  )}
                  {isEditable && canUpdate && (
                    <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {ppmp.items.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {item.itemCode ?? "—"}
                    </td>
                    <td className="px-4 py-3">{item.itemName ?? "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {item.unitOfMeasureCode ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                      {formatQuantity(item.plannedQuantity)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                      {formatAmount(item.estimatedUnitCost)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                      {formatAmount(item.estimatedTotalCost)}
                    </td>
                    {ppmp.status === "Approved" && (
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                        {formatQuantity(item.approvedQuantity)}
                      </td>
                    )}
                    {isEditable && canUpdate && (
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setEditItem(item)}
                            aria-label={`Edit ${item.itemName ?? "item"}`}
                            title="Edit item"
                            className="text-muted-foreground"
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setRemoveItem(item)}
                            aria-label={`Remove ${item.itemName ?? "item"}`}
                            title="Remove item"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border p-4">
          <h2 className="font-semibold">Approval history</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Every PPMP action with the actor and resulting status.
          </p>
        </div>

        {ppmp.approvalHistory.length === 0 ? (
          <div className="p-10 text-center text-sm text-muted-foreground">
            No approval history has been recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Action
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Previous status
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    New status
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Actor
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Comments
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Occurred
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {ppmp.approvalHistory.map((entry) => (
                  <tr key={entry.id} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {approvalActionLabels[entry.action] ?? entry.action}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {entry.previousStatus ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {entry.newStatus ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {entry.actorEmployeeName ?? "—"}
                    </td>
                    <td className="max-w-sm px-4 py-3 text-muted-foreground">
                      {entry.comments || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDateTime(entry.occurredAtUtc)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isAddItemOpen && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setIsAddItemOpen(false);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add PPMP item</DialogTitle>
              <DialogDescription>
                Select an active inventory item and enter the planned quantity
                and estimated unit cost.
              </DialogDescription>
            </DialogHeader>

            <AddPpmpItemForm
              ppmp={ppmp}
              onCancel={() => setIsAddItemOpen(false)}
              onSuccess={() => {
                setIsAddItemOpen(false);
                showSuccess("PPMP item added successfully.");
              }}
            />
          </DialogContent>
        </Dialog>
      )}

      {isEditPpmpOpen && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setIsEditPpmpOpen(false);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit PPMP details</DialogTitle>
              <DialogDescription>
                Update the PPMP code or description. This is only available
                while the PPMP is editable.
              </DialogDescription>
            </DialogHeader>

            <EditPpmpForm
              ppmp={ppmp}
              onCancel={() => setIsEditPpmpOpen(false)}
              onSuccess={() => {
                setIsEditPpmpOpen(false);
                showSuccess("PPMP details updated successfully.");
              }}
            />
          </DialogContent>
        </Dialog>
      )}

      {editItem && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setEditItem(null);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit PPMP item</DialogTitle>
              <DialogDescription>
                Adjust the planned quantity or estimated unit cost. The
                estimated total cost is calculated automatically.
              </DialogDescription>
            </DialogHeader>

            <EditPpmpItemForm
              ppmp={ppmp}
              item={editItem}
              onCancel={() => setEditItem(null)}
              onSuccess={() => {
                setEditItem(null);
                showSuccess("PPMP item updated successfully.");
              }}
            />
          </DialogContent>
        </Dialog>
      )}

      {removeItem && (
        <RemovePpmpItemDialog
          ppmp={ppmp}
          item={removeItem}
          onClose={() => setRemoveItem(null)}
          onSuccess={() => {
            setRemoveItem(null);
            showSuccess("PPMP item removed successfully.");
          }}
        />
      )}

      {workflowAction && (
        <PpmpApprovalDialog
          ppmp={ppmp}
          action={workflowAction}
          onClose={() => setWorkflowAction(null)}
          onSuccess={(action) => {
            setWorkflowAction(null);
            showSuccess(workflowSuccessMessages[action]);
          }}
        />
      )}
    </section>
  );
}
