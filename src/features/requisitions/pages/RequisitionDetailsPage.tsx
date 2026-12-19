import { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  LoaderCircle,
  Pencil,
  Plus,
  Send,
  Trash2,
  XCircle,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";

import AddRequisitionItemDialog from "@/features/requisitions/components/AddRequisitionItemDialog";
import EditRequisitionItemDialog from "@/features/requisitions/components/EditRequisitionItemDialog";
import RequisitionActionDialog from "@/features/requisitions/components/RequisitionActionDialog";
import RequisitionApprovalProgress from "@/features/requisitions/components/RequisitionApprovalProgress";
import RequisitionIssuancesPanel from "@/features/requisitions/components/RequisitionIssuancesPanel";
import RequisitionStatusBadge from "@/features/requisitions/components/RequisitionStatusBadge";
import {
  cancelRequisition,
  removeRequisitionItem,
  submitRequisition,
} from "@/features/requisitions/api/requisition-api";
import { useRequisition } from "@/features/requisitions/hooks/use-requisitions";
import { REQUISITION_PERMISSIONS } from "@/features/requisitions/permissions";
import { FULFILLMENT_PERMISSIONS } from "@/features/fulfillment/permissions";
import type { RequisitionItem } from "@/features/requisitions/types/requisition";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import {
  formatAmount,
  formatQuantity,
} from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";

/** Backend allows cancellation only while the requisition is draft or submitted. */
const CANCELLABLE_STATUSES = ["Draft", "Submitted"];

export default function RequisitionDetailsPage() {
  const { requisitionId } = useParams<{ requisitionId: string }>();
  const { hasPermission } = usePermissions();
  const requisitionQuery = useRequisition(requisitionId ?? null);

  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<RequisitionItem | null>(null);
  const [removingItem, setRemovingItem] = useState<RequisitionItem | null>(
    null,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const requisition = requisitionQuery.data;

  function showSuccess(message: string) {
    setSuccessMessage(message);
    window.setTimeout(() => setSuccessMessage(""), 6000);
  }

  if (requisitionQuery.isPending) {
    return (
      <section className="space-y-6">
        <Link
          to="/requisitions"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to requisitions
        </Link>
        <div
          role="status"
          className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card p-12 text-sm text-muted-foreground"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Loading requisition...
        </div>
      </section>
    );
  }

  if (requisitionQuery.isError || !requisition) {
    const notFound =
      requisitionQuery.error instanceof ApiError &&
      requisitionQuery.error.status === 404;

    return (
      <section className="space-y-6">
        <Link
          to="/requisitions"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to requisitions
        </Link>
        <div className="rounded-xl border border-border bg-card p-10 text-center">
          <p className="font-medium">
            {notFound ? "Requisition not found" : "Unable to load requisition"}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {notFound
              ? "This requisition may have been removed or you may not have access to it."
              : getApiErrorMessage(
                  requisitionQuery.error,
                  "An unexpected error occurred.",
                )}
          </p>
          {!notFound && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void requisitionQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          )}
        </div>
      </section>
    );
  }

  const isDraft = requisition.status === "Draft";
  const canManageItems =
    isDraft && hasPermission(REQUISITION_PERMISSIONS.update);
  const canSubmit =
    isDraft && hasPermission(REQUISITION_PERMISSIONS.submit);
  const canCancel =
    hasPermission(REQUISITION_PERMISSIONS.cancel) &&
    CANCELLABLE_STATUSES.includes(requisition.status);

  const estimatedTotal = requisition.items.reduce(
    (total, item) => total + item.quantityRequested * item.estimatedUnitCost,
    0,
  );

  return (
    <section className="space-y-6">
      <div>
        <Link
          to="/requisitions"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to requisitions
        </Link>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">REQUISITION</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">
              {requisition.requisitionNumber}
            </h1>
            <RequisitionStatusBadge status={requisition.status} />
          </div>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            {requisition.purpose}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Requested by {requisition.requestedBy?.fullName ?? "—"}
            {requisition.requestedBy?.employeeNumber
              ? ` (${requisition.requestedBy.employeeNumber})`
              : ""}
            {" · "}Received by{" "}
            {requisition.receivedBy?.fullName ?? "not designated"}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canManageItems && (
            <Button
              type="button"
              onClick={() => setIsAddItemOpen(true)}
              className="h-10 px-4"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add PPMP item
            </Button>
          )}

          <Link to={`/requisitions/${requisition.id}/slip`}
            className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-medium hover:bg-muted">
            Print requisition
          </Link>
          {canSubmit && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsSubmitting(true)}
              className="h-10 px-4"
            >
              <Send className="size-4" aria-hidden="true" />
              Submit for approval
            </Button>
          )}

          {hasPermission(FULFILLMENT_PERMISSIONS.read) &&
            ["Approved", "FulfillmentInProgress", "Fulfilled"].includes(
              requisition.status,
            ) && (
              <Link
                to={`/requisitions/${requisition.id}/fulfillment`}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
              >
                <ClipboardList className="size-4" aria-hidden="true" />
                Fulfillment progress
              </Link>
            )}

          {canCancel && (
            <Button
              type="button"
              variant="destructive"
              onClick={() => setIsCancelling(true)}
              className="h-10 px-4"
            >
              <XCircle className="size-4" aria-hidden="true" />
              Cancel requisition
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Fiscal year
          </p>
          <p className="mt-1 font-semibold">
            {requisition.fiscalYear
              ? `${requisition.fiscalYear.code} — ${requisition.fiscalYear.name}`
              : "—"}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Department
          </p>
          <p className="mt-1 font-semibold">
            {requisition.department?.name ?? "—"}
          </p>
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
            Estimated total
          </p>
          <p className="mt-1 font-semibold tabular-nums">
            {formatAmount(estimatedTotal)}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border p-4">
          <h2 className="font-semibold">Requisition items</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Every item is linked to an approved PPMP item for strict allocation.
          </p>
        </div>

        {requisition.items.length === 0 ? (
          <div className="flex flex-col items-center p-10 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ClipboardList className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">No items in this requisition</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {isDraft
                ? "Add items from the department's approved PPMP. Manual item entry is not allowed."
                : "Items can only be added while the requisition is in draft."}
            </p>
            {canManageItems && (
              <Button
                type="button"
                onClick={() => setIsAddItemOpen(true)}
                className="mt-4 h-10 px-4"
              >
                <Plus className="size-4" aria-hidden="true" />
                Add PPMP item
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Stock number
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Item name
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    UOM
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    PPMP item
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Requested
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Fulfilled
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Remaining
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Estimated unit cost
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Estimated total
                  </th>
                  {canManageItems && (
                    <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                      Actions
                    </th>
                  )}
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {requisition.items.map((item) => (
                  <tr key={item.id} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {item.stockNumber ?? "—"}
                    </td>
                    <td className="px-4 py-3">
                      {item.itemName ?? "—"}
                      {item.notes && (
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {item.notes}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {item.unitOfMeasureCode ?? "—"}
                    </td>
                    <td
                      className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground"
                      title={item.ppmpItemId}
                    >
                      {item.ppmpItemId.slice(0, 8)}…
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                      {formatQuantity(item.quantityRequested)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                      {formatQuantity(item.fulfilledQuantity)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                      {formatQuantity(item.remainingQuantity)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                      {formatAmount(item.estimatedUnitCost)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                      {formatAmount(
                        item.quantityRequested * item.estimatedUnitCost,
                      )}
                    </td>
                    {canManageItems && (
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setEditingItem(item)}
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
                            onClick={() => setRemovingItem(item)}
                            aria-label={`Remove ${item.itemName ?? "item"}`}
                            title="Remove item"
                            className="text-muted-foreground"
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

      <RequisitionIssuancesPanel requisition={requisition} />

      <RequisitionApprovalProgress requisition={requisition} />

      {isAddItemOpen && (
        <AddRequisitionItemDialog
          requisition={requisition}
          onClose={() => setIsAddItemOpen(false)}
          onSuccess={() => {
            setIsAddItemOpen(false);
            showSuccess("Requisition item added successfully.");
          }}
        />
      )}

      {editingItem && (
        <EditRequisitionItemDialog
          requisition={requisition}
          item={editingItem}
          onClose={() => setEditingItem(null)}
          onSuccess={(message) => {
            setEditingItem(null);
            showSuccess(message);
          }}
        />
      )}

      {removingItem && (
        <RequisitionActionDialog
          title="Remove requisition item?"
          description="The item returns its reserved PPMP quantity and budget. This cannot be undone."
          reference={removingItem.itemName ?? "Requisition item"}
          detail={`Requested ${formatQuantity(
            removingItem.quantityRequested,
          )} · Estimated total ${formatAmount(
            removingItem.quantityRequested * removingItem.estimatedUnitCost,
          )}`}
          confirmLabel="Remove item"
          pendingLabel="Removing..."
          successMessage="Requisition item removed."
          destructive
          run={() => removeRequisitionItem(requisition.id, removingItem.id)}
          invalidateQueryKeys={[["requisitions"], ["planning", "ppmps"]]}
          onClose={() => setRemovingItem(null)}
          onSuccess={(message) => {
            setRemovingItem(null);
            showSuccess(message);
          }}
        />
      )}

      {isSubmitting && (
        <RequisitionActionDialog
          title="Submit requisition for approval?"
          description="Submitting starts the department's requisition approval workflow. Items can no longer be changed after submission."
          reference={requisition.requisitionNumber}
          detail={`${requisition.items.length} item${
            requisition.items.length === 1 ? "" : "s"
          } · Estimated total ${formatAmount(estimatedTotal)}`}
          confirmLabel="Submit requisition"
          pendingLabel="Submitting..."
          successMessage={`Requisition ${requisition.requisitionNumber} submitted for approval.`}
          note="The backend re-validates every PPMP allocation before the approval starts."
          run={() => submitRequisition(requisition.id)}
          invalidateQueryKeys={[
            ["requisitions"],
            ["approvals"],
            ["planning", "ppmps"],
          ]}
          onClose={() => setIsSubmitting(false)}
          onSuccess={(message) => {
            setIsSubmitting(false);
            showSuccess(message);
          }}
        />
      )}

      {isCancelling && (
        <RequisitionActionDialog
          title="Cancel requisition?"
          description="A cancelled requisition cannot be submitted, approved, or issued. The cancellation is recorded by the backend."
          reference={requisition.requisitionNumber}
          detail={`Current status ${requisition.status}`}
          confirmLabel="Cancel requisition"
          pendingLabel="Cancelling..."
          successMessage={`Requisition ${requisition.requisitionNumber} cancelled.`}
          destructive
          run={() => cancelRequisition(requisition.id)}
          invalidateQueryKeys={[["requisitions"], ["approvals"]]}
          onClose={() => setIsCancelling(false)}
          onSuccess={(message) => {
            setIsCancelling(false);
            showSuccess(message);
          }}
        />
      )}
    </section>
  );
}
