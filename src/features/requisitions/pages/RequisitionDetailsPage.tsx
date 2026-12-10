import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  LoaderCircle,
  Plus,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";

import AddRequisitionItemDialog from "@/features/requisitions/components/AddRequisitionItemDialog";
import RequisitionStatusBadge from "@/features/requisitions/components/RequisitionStatusBadge";
import { useRequisition } from "@/features/requisitions/hooks/use-requisitions";
import { REQUISITION_PERMISSIONS } from "@/features/requisitions/permissions";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { useInventoryItems } from "@/features/inventory/hooks/use-inventory-items";
import { useFiscalYears } from "@/features/planning/hooks/use-fiscal-years";
import {
  formatAmount,
  formatQuantity,
} from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { useDepartments } from "@/features/organization/departments/hooks/use-departments";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";

export default function RequisitionDetailsPage() {
  const { requisitionId } = useParams<{ requisitionId: string }>();
  const { hasPermission } = usePermissions();
  const requisitionQuery = useRequisition(requisitionId ?? null);
  const inventoryItemsQuery = useInventoryItems();
  const fiscalYearsQuery = useFiscalYears();
  const departmentsQuery = useDepartments();
  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const requisition = requisitionQuery.data;

  const inventoryItemById = useMemo(
    () =>
      new Map(
        (inventoryItemsQuery.data ?? []).map((item) => [item.id, item]),
      ),
    [inventoryItemsQuery.data],
  );

  const fiscalYear = useMemo(
    () =>
      (fiscalYearsQuery.data ?? []).find(
        (item) => item.id === requisition?.fiscalYearId,
      ),
    [fiscalYearsQuery.data, requisition?.fiscalYearId],
  );

  const department = useMemo(
    () =>
      (departmentsQuery.data ?? []).find(
        (item) => item.id === requisition?.departmentId,
      ),
    [departmentsQuery.data, requisition?.departmentId],
  );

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
  const canAddItems =
    isDraft && hasPermission(REQUISITION_PERMISSIONS.update);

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
        </div>

        {canAddItems && (
          <Button
            type="button"
            onClick={() => setIsAddItemOpen(true)}
            className="h-10 px-4"
          >
            <Plus className="size-4" aria-hidden="true" />
            Add PPMP item
          </Button>
        )}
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
            {fiscalYear ? `${fiscalYear.code} — ${fiscalYear.name}` : "—"}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Department
          </p>
          <p className="mt-1 font-semibold">
            {department ? department.name : "—"}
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
            {canAddItems && (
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
                    Item code
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Item name
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    PPMP item
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Quantity requested
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Fulfilled quantity
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Estimated unit cost
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Estimated total
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Notes
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {requisition.items.map((item) => {
                  const inventoryItem = inventoryItemById.get(
                    item.inventoryItemId,
                  );

                  return (
                    <tr key={item.id} className="hover:bg-muted/30">
                      <td className="whitespace-nowrap px-4 py-3 font-medium">
                        {inventoryItem?.itemCode ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        {inventoryItem?.name ?? "—"}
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
                        {formatAmount(item.estimatedUnitCost)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                        {formatAmount(
                          item.quantityRequested * item.estimatedUnitCost,
                        )}
                      </td>
                      <td className="max-w-xs px-4 py-3 text-muted-foreground">
                        {item.notes || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isAddItemOpen && (
        <AddRequisitionItemDialog
          requisition={requisition}
          onClose={() => setIsAddItemOpen(false)}
          onSuccess={() => {
            setIsAddItemOpen(false);
            setSuccessMessage("Requisition item added successfully.");
            window.setTimeout(() => setSuccessMessage(""), 4000);
          }}
        />
      )}
    </section>
  );
}
