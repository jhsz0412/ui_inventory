import { useState } from "react";
import {
  CheckCircle2,
  Eye,
  LoaderCircle,
  PackageCheck,
  RefreshCw,
} from "lucide-react";

import IssuanceDetailsDialog from "@/features/requisitions/components/IssuanceDetailsDialog";
import IssueRequisitionDialog from "@/features/requisitions/components/IssueRequisitionDialog";
import { useRequisitionIssuances } from "@/features/requisitions/hooks/use-requisitions";
import { REQUISITION_PERMISSIONS } from "@/features/requisitions/permissions";
import type { Requisition } from "@/features/requisitions/types/requisition";
import { getIssuableQuantity } from "@/features/requisitions/utils/issuance";
import { getRequisitionErrorMessage } from "@/features/requisitions/utils/errors";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { formatQuantity } from "@/features/planning/shared/utils/format";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type RequisitionIssuancesPanelProps = {
  requisition: Requisition;
};

const WAREHOUSE_STATUSES = ["Approved", "FulfillmentInProgress"];

/**
 * Warehouse issuance history for one requisition.
 *
 * Issuing is only offered when the backend accepts it: the requisition must be
 * Approved or FulfillmentInProgress, at least one item must still have a
 * remaining quantity, and the caller needs `requisitions.issue`. Direct
 * aggregate fulfilment (`POST /requisitions/{id}/fulfill`) is deliberately not
 * exposed because the backend rejects it.
 */
export default function RequisitionIssuancesPanel({
  requisition,
}: RequisitionIssuancesPanelProps) {
  const { hasPermission } = usePermissions();
  const canReadIssuances = hasPermission(
    REQUISITION_PERMISSIONS.issuancesRead,
  );
  const canIssue = hasPermission(REQUISITION_PERMISSIONS.issue);

  const issuancesQuery = useRequisitionIssuances(
    requisition.id,
    canReadIssuances,
  );

  const [isIssueOpen, setIsIssueOpen] = useState(false);
  const [openIssuanceId, setOpenIssuanceId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const issuances = issuancesQuery.data ?? [];
  const hasIssuableItems = requisition.items.some(
    (item) => getIssuableQuantity(item) > 0,
  );
  const canIssueNow =
    canIssue &&
    hasIssuableItems &&
    WAREHOUSE_STATUSES.includes(requisition.status);

  return (
    <div className="rounded-xl border border-border bg-card">
      <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="font-semibold">Warehouse issuances</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Each issuance deducts stock from a specific storage location and
            records an audited transaction.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canReadIssuances && (
            <Button
              type="button"
              variant="outline"
              onClick={() => void issuancesQuery.refetch()}
              disabled={issuancesQuery.isFetching}
              className="h-10 px-4"
            >
              <RefreshCw
                className={cn(
                  "size-4",
                  issuancesQuery.isFetching && "animate-spin",
                )}
                aria-hidden="true"
              />
              Refresh
            </Button>
          )}

          {canIssueNow && (
            <Button
              type="button"
              onClick={() => setIsIssueOpen(true)}
              className="h-10 px-4"
            >
              <PackageCheck className="size-4" aria-hidden="true" />
              Issue items
            </Button>
          )}
        </div>
      </div>

      {successMessage && (
        <div
          role="status"
          className="m-4 flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{successMessage}</span>
        </div>
      )}

      {!canReadIssuances ? (
        <p className="p-4 text-sm text-muted-foreground">
          Issuance history requires the requisitions.issuances.read permission.
        </p>
      ) : issuancesQuery.isPending ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Loading issuances...
        </div>
      ) : issuancesQuery.isError ? (
        <div className="p-8 text-center">
          <p className="font-medium">Unable to load issuances</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {getRequisitionErrorMessage(
              issuancesQuery.error,
              "An unexpected error occurred.",
            )}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void issuancesQuery.refetch()}
            className="mt-4 h-10 px-4"
          >
            Try again
          </Button>
        </div>
      ) : issuances.length === 0 ? (
        <div className="flex flex-col items-center p-10 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <PackageCheck className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-medium">No warehouse issuance yet</p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Approved requisitions can be issued from the warehouse. Partial
            issuance is allowed: each document only deducts the quantities you
            enter.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                  Issuance no.
                </th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                  Issued at
                </th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                  Status
                </th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                  Lines
                </th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                  Quantity issued
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Remarks
                </th>
                <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {issuances.map((issuance) => {
                const totalIssued = issuance.items.reduce(
                  (total, item) => total + item.quantityIssued,
                  0,
                );

                return (
                  <tr key={issuance.id} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {issuance.issuanceNumber}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDateTime(issuance.issuedAtUtc)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {issuance.status}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                      {issuance.items.length}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                      {formatQuantity(totalIssued)}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-muted-foreground">
                      {issuance.remarks || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex justify-end">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setOpenIssuanceId(issuance.id)}
                          aria-label={`View issuance ${issuance.issuanceNumber}`}
                          title="View issuance document"
                          className="text-muted-foreground"
                        >
                          <Eye className="size-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {canIssue && !canIssueNow && hasIssuableItems && (
        <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
          Items can be issued only while the requisition is approved or in
          fulfillment progress. The current status is {requisition.status}.
        </p>
      )}

      {isIssueOpen && (
        <IssueRequisitionDialog
          requisition={requisition}
          onClose={() => setIsIssueOpen(false)}
          onSuccess={(message) => {
            setIsIssueOpen(false);
            setSuccessMessage(message);
          }}
        />
      )}

      {openIssuanceId && (
        <IssuanceDetailsDialog
          issuanceId={openIssuanceId}
          onClose={() => setOpenIssuanceId(null)}
          onChanged={() => {
            void issuancesQuery.refetch();
          }}
        />
      )}
    </div>
  );
}
