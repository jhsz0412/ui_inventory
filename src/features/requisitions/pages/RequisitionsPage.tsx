import { useState } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import { useNavigate } from "react-router-dom";

import CreateRequisitionForm from "@/features/requisitions/components/CreateRequisitionForm";
import RequisitionStatusBadge from "@/features/requisitions/components/RequisitionStatusBadge";
import FulfillmentStatusBadge from "@/features/fulfillment/components/FulfillmentStatusBadge";
import { useRequisitionList } from "@/features/requisitions/hooks/use-requisition-list";
import RequisitionListFilters from "@/features/requisitions/components/RequisitionListFilters";
import { defaultRequisitionListFilters } from "@/features/requisitions/types/requisition-list";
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
import {
  RequisitionPagination,
  RequisitionResultState,
  RequisitionWorkspaceHeader,
} from "@/features/requisitions/components/RequisitionWorkspace";
import { trackingLabel } from "@/features/requisitions/types/requisition-tracking";

export default function RequisitionsPage() {
  const navigate = useNavigate();
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission(REQUISITION_PERMISSIONS.create);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [filters, setFilters] = useState(defaultRequisitionListFilters);
  const [filterVersion, setFilterVersion] = useState(0);
  const requisitionsQuery = useRequisitionList(filters);

  const requisitions = requisitionsQuery.data?.items ?? [];
  const totalCount = requisitionsQuery.data?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / filters.pageSize));

  const loadErrorMessage = requisitionsQuery.isError
    ? getApiErrorMessage(
        requisitionsQuery.error,
        "Unable to load requisitions.",
      )
    : "";

  return (
    <section className="space-y-6">
      <RequisitionWorkspaceHeader
        title="Department Requisitions"
        description="Find, create, and manage the requisitions you have access to."
        onRefresh={() => void requisitionsQuery.refetch()}
        isFetching={requisitionsQuery.isFetching}
        actions={canCreate && (
          <Button onClick={() => setIsCreateOpen(true)} className="h-10 px-4">
            <Plus className="size-4" aria-hidden="true" />
            Create requisition
          </Button>
        )}
      />

      <RequisitionListFilters
        key={filterVersion}
        filters={filters}
        creators={requisitionsQuery.data?.creators ?? []}
        fiscalYears={requisitionsQuery.data?.fiscalYears ?? []}
        onApply={setFilters}
        onClear={() => {
          setFilters(defaultRequisitionListFilters);
          setFilterVersion(previous => previous + 1);
        }}
      />

      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border p-4">
          <h2 className="font-semibold">Requisition records</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {requisitionsQuery.isPending
              ? "Loading requisitions..."
              : `${totalCount} matching requisition${
                  totalCount === 1 ? "" : "s"
                }`}
          </p>
        </div>

        {requisitionsQuery.isPending ? (
          <RequisitionResultState message="Loading requisitions..." loading />
        ) : requisitionsQuery.isError ? (
          <RequisitionResultState message={loadErrorMessage} onRetry={() => void requisitionsQuery.refetch()} />
        ) : requisitions.length === 0 ? (
          <RequisitionResultState message="No matching requisitions. Adjust or clear your filters to try again." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[54rem] text-left text-sm">
              <thead className="bg-muted/50 text-xs font-medium text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Requisition</th>
                  <th scope="col" className="px-4 py-3 font-medium">Requested by</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Fulfillment progress</th>
                  <th scope="col" className="px-4 py-3 font-medium">Requested</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {requisitions.map((requisition) => (
                  <tr key={requisition.id} className="align-top hover:bg-muted/30">
                    <td className="max-w-[20rem] px-4 py-3">
                      <p className="font-semibold">{requisition.requisitionNumber}</p>
                      <p className="mt-1 break-words text-xs text-muted-foreground">{requisition.purpose}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p>{requisition.creatorName ?? "—"}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{requisition.departmentName ?? "—"}</p>
                      {requisition.recipientName && (
                        <p className="mt-1 text-xs text-muted-foreground">Recipient: {requisition.recipientName}</p>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <RequisitionStatusBadge status={requisition.status} />
                      <p className="mt-1 text-xs text-muted-foreground">Approval: {trackingLabel(requisition.approvalStatus)}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted-foreground">
                      {requisition.fulfillmentStatus
                        ? <FulfillmentStatusBadge status={requisition.fulfillmentStatus} />
                        : <span>Not started</span>}
                      <p className="mt-1 tabular-nums">Issued {requisition.issuedQuantity} / {requisition.requestedQuantity} · Received {requisition.receivedQuantity}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs">
                      <p>{formatDateTime(requisition.requestedAtUtc)}</p>
                      <p className="mt-1 text-muted-foreground">
                        {requisition.fiscalYearCode ?? "No fiscal year"} · {requisition.itemCount} {requisition.itemCount === 1 ? "item" : "items"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/requisitions/${requisition.id}`)}
                        aria-label={`View ${requisition.requisitionNumber}`}
                      >
                        View
                        <ArrowUpRight className="size-3.5" aria-hidden="true" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!requisitionsQuery.isPending && !requisitionsQuery.isError && (
          <RequisitionPagination
            label="Requisition pagination"
            page={filters.page}
            pages={totalPages}
            total={totalCount}
            fetching={requisitionsQuery.isFetching}
            onPageChange={page => setFilters(previous => ({ ...previous, page }))}
          />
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
