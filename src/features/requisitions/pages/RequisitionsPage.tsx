import { useState } from "react";
import {
  ClipboardList,
  Eye,
  LoaderCircle,
  Plus,
  RefreshCw,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import CreateRequisitionForm from "@/features/requisitions/components/CreateRequisitionForm";
import RequisitionStatusBadge from "@/features/requisitions/components/RequisitionStatusBadge";
import { useRequisitions } from "@/features/requisitions/hooks/use-requisitions";
import { REQUISITION_PERMISSIONS } from "@/features/requisitions/permissions";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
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

export default function RequisitionsPage() {
  const navigate = useNavigate();
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission(REQUISITION_PERMISSIONS.create);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const requisitionsQuery = useRequisitions();

  const requisitions = requisitionsQuery.data ?? [];

  const loadErrorMessage = requisitionsQuery.isError
    ? getApiErrorMessage(
        requisitionsQuery.error,
        "Unable to load requisitions.",
      )
    : "";

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">OPERATIONS</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Requisitions
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Request inventory items from the department's approved PPMP.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {hasPermission(REQUISITION_PERMISSIONS.read) && <Link className="self-center text-sm text-primary hover:underline" to="/requisitions/overview">Requisition Overview</Link>}
          {canCreate && (
            <Button
              onClick={() => setIsCreateOpen(true)}
              className="h-10 px-4"
            >
              <Plus className="size-4" aria-hidden="true" />
              Create requisition
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => void requisitionsQuery.refetch()}
            disabled={requisitionsQuery.isFetching}
            className="h-10 px-4"
          >
            <RefreshCw
              className={cn(
                "size-4",
                requisitionsQuery.isFetching && "animate-spin",
              )}
              aria-hidden="true"
            />
            {requisitionsQuery.isFetching ? "Refreshing..." : "Refresh"}
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border p-4">
          <h2 className="font-semibold">Requisition records</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {requisitionsQuery.isPending
              ? "Loading requisitions..."
              : `${requisitions.length} requisition${
                  requisitions.length === 1 ? "" : "s"
                }`}
          </p>
        </div>

        {requisitionsQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading requisitions...
          </div>
        ) : requisitionsQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load requisitions</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void requisitionsQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : requisitions.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ClipboardList className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">No requisitions yet</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Create a requisition for an open fiscal year, then add items from
              the department's approved PPMP.
            </p>
            {canCreate && (
              <Button
                onClick={() => setIsCreateOpen(true)}
                className="mt-4 h-10 px-4"
              >
                <Plus className="size-4" aria-hidden="true" />
                Create requisition
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Requisition no.
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Requested by
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Department
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Fiscal year
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Purpose
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Items
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Requested
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {requisitions.map((requisition) => (
                  <tr key={requisition.id} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {requisition.requisitionNumber}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="block">
                        {requisition.requestedBy?.fullName ?? "—"}
                      </span>
                      {requisition.requestedBy?.employeeNumber && (
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          {requisition.requestedBy.employeeNumber}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {requisition.department?.name ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {requisition.fiscalYear?.code ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <RequisitionStatusBadge status={requisition.status} />
                    </td>
                    <td className="max-w-sm px-4 py-3 text-muted-foreground">
                      {requisition.purpose}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                      {requisition.items.length}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDateTime(requisition.requestedAtUtc)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() =>
                            navigate(`/requisitions/${requisition.id}`)
                          }
                          aria-label={`View ${requisition.requisitionNumber}`}
                          title="View requisition"
                          className="text-muted-foreground"
                        >
                          <Eye className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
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
              <DialogTitle>Create requisition</DialogTitle>
              <DialogDescription>
                Create a draft requisition for an open fiscal year. Items are
                added from the department's approved PPMP.
              </DialogDescription>
            </DialogHeader>

            <CreateRequisitionForm
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={(requisition) => {
                setIsCreateOpen(false);
                navigate(`/requisitions/${requisition.id}`);
              }}
            />
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
