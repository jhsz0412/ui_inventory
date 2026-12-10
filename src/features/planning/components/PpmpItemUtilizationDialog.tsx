import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";

import { getPpmpItemUtilization } from "@/features/planning/api/ppmp-api";
import {
  formatAmount,
  formatQuantity,
  getUsagePercent,
} from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type PpmpItemUtilizationDialogProps = {
  ppmpId: string;
  itemId: string;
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
    <div className="flex items-center justify-between gap-4 border-b border-border py-2 text-sm last:border-b-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}

export default function PpmpItemUtilizationDialog({
  ppmpId,
  itemId,
  onClose,
}: PpmpItemUtilizationDialogProps) {
  const itemQuery = useQuery({
    queryKey: ["planning", "ppmps", ppmpId, "utilization", "items", itemId],
    queryFn: () => getPpmpItemUtilization(ppmpId, itemId),
    staleTime: 0,
  });

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>PPMP item utilization</DialogTitle>
          <DialogDescription>
            Authoritative reserved and fulfilled values from the planning
            service.
          </DialogDescription>
        </DialogHeader>

        {itemQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading item utilization...
          </div>
        ) : itemQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load item utilization</p>
            <p className="text-sm text-muted-foreground">
              {getApiErrorMessage(
                itemQuery.error,
                "An unexpected error occurred.",
              )}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void itemQuery.refetch()}
              className="h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : itemQuery.data ? (
          <div className="space-y-4">
            <div className="rounded-lg border border-border bg-muted/40 p-4">
              <p className="font-medium">{itemQuery.data.itemName ?? "—"}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {itemQuery.data.itemCode ?? "—"} ·{" "}
                {itemQuery.data.unitOfMeasureCode ?? "—"}
              </p>
            </div>

            <dl>
              <DetailRow
                label="Approved quantity"
                value={formatQuantity(itemQuery.data.approvedQuantity)}
              />
              <DetailRow
                label="Reserved quantity"
                value={formatQuantity(itemQuery.data.reservedQuantity)}
              />
              <DetailRow
                label="Fulfilled quantity"
                value={formatQuantity(itemQuery.data.fulfilledQuantity)}
              />
              <DetailRow
                label="Remaining quantity"
                value={formatQuantity(itemQuery.data.remainingQuantity)}
              />
              <DetailRow
                label="Estimated unit cost"
                value={formatAmount(itemQuery.data.estimatedUnitCost)}
              />
              <DetailRow
                label="Approved budget"
                value={formatAmount(itemQuery.data.approvedBudget)}
              />
              <DetailRow
                label="Reserved budget"
                value={formatAmount(itemQuery.data.reservedBudget)}
              />
              <DetailRow
                label="Fulfilled budget"
                value={formatAmount(itemQuery.data.fulfilledBudget)}
              />
              <DetailRow
                label="Remaining budget"
                value={formatAmount(itemQuery.data.remainingBudget)}
              />
            </dl>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
                <span>Budget utilization</span>
                <span>
                  {getUsagePercent(
                    itemQuery.data.reservedBudget +
                      itemQuery.data.fulfilledBudget,
                    itemQuery.data.approvedBudget,
                  ).toFixed(0)}
                  %
                </span>
              </div>
              <div
                className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted"
                role="img"
                aria-label="Reserved and fulfilled budget usage"
              >
                <div
                  className="bg-emerald-500"
                  style={{
                    width: `${getUsagePercent(
                      itemQuery.data.fulfilledBudget,
                      itemQuery.data.approvedBudget,
                    )}%`,
                  }}
                />
                <div
                  className="bg-amber-500"
                  style={{
                    width: `${getUsagePercent(
                      itemQuery.data.reservedBudget,
                      itemQuery.data.approvedBudget,
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>
        ) : null}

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
