import { useState } from "react";
import { CheckCircle2, LoaderCircle, RotateCcw, Wrench } from "lucide-react";

import IssuanceCorrectionDialog from "@/features/requisitions/components/IssuanceCorrectionDialog";
import IssuanceReturnDialog from "@/features/requisitions/components/IssuanceReturnDialog";
import {
  useIssuanceCorrections,
  useIssuanceReturns,
  useRequisitionIssuance,
} from "@/features/requisitions/hooks/use-requisitions";
import { REQUISITION_PERMISSIONS } from "@/features/requisitions/permissions";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { getRequisitionErrorMessage } from "@/features/requisitions/utils/errors";
import { formatQuantity } from "@/features/planning/shared/utils/format";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type IssuanceDetailsDialogProps = {
  issuanceId: string;
  onClose: () => void;
  onChanged: () => void;
};

/**
 * Printable warehouse issuance document with its returns and corrections.
 *
 * Reads: `requisitions.issuances.read` for the document,
 * `requisitions.returns.read` and `requisitions.corrections.read` for the
 * history. Writing a return needs `requisitions.returns.create`; correcting
 * needs `requisitions.corrections.create`. Both are only offered while the
 * backend status is `Issued`.
 */
export default function IssuanceDetailsDialog({
  issuanceId,
  onClose,
  onChanged,
}: IssuanceDetailsDialogProps) {
  const { hasPermission } = usePermissions();
  const canReadReturns = hasPermission(REQUISITION_PERMISSIONS.returnsRead);
  const canReadCorrections = hasPermission(
    REQUISITION_PERMISSIONS.correctionsRead,
  );
  const canCreateReturn = hasPermission(
    REQUISITION_PERMISSIONS.returnsCreate,
  );
  const canCreateCorrection = hasPermission(
    REQUISITION_PERMISSIONS.correctionsCreate,
  );

  const issuanceQuery = useRequisitionIssuance(issuanceId);
  const returnsQuery = useIssuanceReturns(issuanceId, canReadReturns);
  const correctionsQuery = useIssuanceCorrections(
    issuanceId,
    canReadCorrections,
  );

  const [mode, setMode] = useState<"none" | "return" | "correct">("none");
  const [successMessage, setSuccessMessage] = useState("");

  const issuance = issuanceQuery.data;
  const returns = returnsQuery.data;
  const corrections = correctionsQuery.data;
  const isIssued = issuance?.status === "Issued";

  if (issuanceQuery.isPending) {
    return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Warehouse issuance</DialogTitle>
            <DialogDescription>
              Loading the issuance document...
            </DialogDescription>
          </DialogHeader>
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading issuance...
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (issuanceQuery.isError || !issuance) {
    const notFound =
      issuanceQuery.error instanceof ApiError &&
      issuanceQuery.error.status === 404;

    return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Warehouse issuance</DialogTitle>
            <DialogDescription>
              {notFound
                ? "This issuance document was not found or is not visible to you."
                : "The issuance document could not be loaded."}
            </DialogDescription>
          </DialogHeader>
          {!notFound && (
            <p className="text-sm text-destructive">
              {getRequisitionErrorMessage(
                issuanceQuery.error,
                "An unexpected error occurred.",
              )}
            </p>
          )}
          <DialogFooter>
            {!notFound && (
              <Button
                type="button"
                variant="outline"
                onClick={() => void issuanceQuery.refetch()}
                className="h-10 px-4"
              >
                Try again
              </Button>
            )}
            <Button
              type="button"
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

  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open && mode === "none") onClose();
        }}
      >
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{issuance.issuanceNumber}</DialogTitle>
            <DialogDescription>
              RIS {issuance.requisitionNumber} · issued{" "}
              {formatDateTime(issuance.issuedAtUtc)} · status {issuance.status}
            </DialogDescription>
          </DialogHeader>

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

          <div className="grid gap-3 rounded-lg border border-border p-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">Requested by</p>
              <p className="font-medium">
                {issuance.requestedBy?.fullName ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Approved by</p>
              <p className="font-medium">
                {issuance.approvedBy?.fullName ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Issued by</p>
              <p className="font-medium">
                {issuance.issuedBy?.fullName ?? "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Received by</p>
              <p className="font-medium">
                {issuance.receivedBy?.fullName ?? "—"}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Item
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Storage location
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Quantity issued
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {issuance.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3">
                      <span className="block font-medium">
                        {item.itemName ?? "—"}
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        {item.stockNumber ?? "—"} ·{" "}
                        {item.unitOfMeasure ?? "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {item.warehouseCode ? `${item.warehouseCode} / ` : ""}
                      {item.storageLocationCode ?? "—"}
                      {item.storageLocationName
                        ? ` — ${item.storageLocationName}`
                        : ""}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatQuantity(item.quantityIssued)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {issuance.remarks && (
            <p className="text-sm text-muted-foreground">{issuance.remarks}</p>
          )}

          {canReadReturns && (
            <div className="rounded-lg border border-border">
              <div className="border-b border-border p-3">
                <h3 className="text-sm font-semibold">Returns</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Stock received back from this issuance.
                </p>
              </div>
              {returnsQuery.isPending ? (
                <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                  Loading returns...
                </div>
              ) : returnsQuery.isError ? (
                <p className="p-4 text-sm text-destructive">
                  {getRequisitionErrorMessage(
                    returnsQuery.error,
                    "Unable to load returns.",
                  )}
                </p>
              ) : (returns?.length ?? 0) === 0 ? (
                <p className="p-4 text-sm text-muted-foreground">
                  No returns recorded.
                </p>
              ) : (
                <ul className="divide-y divide-border text-sm">
                  {returns?.map((returnDocument) => (
                    <li key={returnDocument.id} className="p-3">
                      <p className="font-medium">
                        {returnDocument.referenceNumber}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatDateTime(returnDocument.returnedAtUtc)}
                        {returnDocument.remarks
                          ? ` · ${returnDocument.remarks}`
                          : ""}
                      </p>
                      <ul className="mt-2 space-y-1">
                        {returnDocument.items.map((item) => {
                          const reference = issuance.items.find(
                            (line) => line.id === item.issuanceItemId,
                          );
                          const location = issuance.items.find(
                            (line) =>
                              line.storageLocationId === item.storageLocationId,
                          );

                          return (
                            <li
                              key={item.id}
                              className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"
                            >
                              <span>
                                {reference?.itemName ?? item.issuanceItemId}
                                {location?.storageLocationCode
                                  ? ` → ${location.storageLocationCode}`
                                  : ""}
                              </span>
                              <span className="tabular-nums">
                                {formatQuantity(item.quantityReturned)}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {canReadCorrections && (
            <div className="rounded-lg border border-border">
              <div className="border-b border-border p-3">
                <h3 className="text-sm font-semibold">Corrections</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Audited quantity corrections with compensating stock movement.
                </p>
              </div>
              {correctionsQuery.isPending ? (
                <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                  Loading corrections...
                </div>
              ) : correctionsQuery.isError ? (
                <p className="p-4 text-sm text-destructive">
                  {getRequisitionErrorMessage(
                    correctionsQuery.error,
                    "Unable to load corrections.",
                  )}
                </p>
              ) : (corrections?.length ?? 0) === 0 ? (
                <p className="p-4 text-sm text-muted-foreground">
                  No corrections recorded.
                </p>
              ) : (
                <ul className="divide-y divide-border text-sm">
                  {corrections?.map((correction) => (
                    <li key={correction.id} className="p-3">
                      <p className="font-medium">
                        {correction.referenceNumber}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {formatDateTime(correction.correctedAtUtc)}
                        {correction.remarks ? ` · ${correction.remarks}` : ""}
                      </p>
                      <ul className="mt-2 space-y-1">
                        {correction.items.map((item) => {
                          const reference = issuance.items.find(
                            (line) => line.id === item.issuanceItemId,
                          );

                          return (
                            <li
                              key={item.id}
                              className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"
                            >
                              <span>
                                {reference?.itemName ?? item.issuanceItemId}
                              </span>
                              <span className="tabular-nums">
                                {formatQuantity(item.originalQuantity)} →{" "}
                                {formatQuantity(item.correctedQuantity)} (
                                {formatQuantity(item.difference)})
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <DialogFooter>
            {isIssued && canCreateReturn && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setMode("return")}
                className="h-10 px-4"
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                Record return
              </Button>
            )}
            {isIssued && canCreateCorrection && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setMode("correct")}
                className="h-10 px-4"
              >
                <Wrench className="size-4" aria-hidden="true" />
                Correct quantities
              </Button>
            )}
            <Button type="button" onClick={onClose} className="h-10 px-4">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {mode === "return" && (
        <IssuanceReturnDialog
          issuance={issuance}
          returns={returns}
          corrections={corrections}
          onClose={() => setMode("none")}
          onSuccess={(message) => {
            setMode("none");
            setSuccessMessage(message);
            onChanged();
          }}
        />
      )}

      {mode === "correct" && (
        <IssuanceCorrectionDialog
          issuance={issuance}
          returns={returns}
          corrections={corrections}
          canReadReturns={canReadReturns}
          onClose={() => setMode("none")}
          onSuccess={(message) => {
            setMode("none");
            setSuccessMessage(message);
            onChanged();
          }}
        />
      )}
    </>
  );
}
