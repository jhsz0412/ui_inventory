import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";

import { useInventoryStockCard } from "@/features/inventory/hooks/use-inventory-stock";
import type { InventoryStockBalanceSummary } from "@/features/inventory/types/inventory-stock";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import {
  formatInventoryQuantity,
  formatSignedQuantity,
} from "@/features/inventory/utils/quantity";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type StockCardDialogProps = {
  item: InventoryStockBalanceSummary;
  onClose: () => void;
};

const pageSize = 20;

const transactionTypeLabels: Record<string, string> = {
  StockIn: "Stock in",
  StockOut: "Stock out",
  Adjustment: "Adjustment",
  Transfer: "Transfer",
};

const transactionTypeStyles: Record<string, string> = {
  StockIn: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  StockOut: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  Adjustment: "bg-muted text-muted-foreground",
  Transfer: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
};

function TransactionTypeBadge({ type }: { type: string }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
        transactionTypeStyles[type] ?? "bg-muted text-muted-foreground",
      )}
    >
      {transactionTypeLabels[type] ?? type}
    </span>
  );
}

export default function StockCardDialog({
  item,
  onClose,
}: StockCardDialogProps) {
  const [page, setPage] = useState(1);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const stockCardQuery = useInventoryStockCard({
    inventoryItemId: item.inventoryItemId,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    page,
    pageSize,
  });

  const stockCard = stockCardQuery.data;
  const totalPages = useMemo(() => {
    if (!stockCard || stockCard.totalCount === 0) return 1;

    return Math.max(1, Math.ceil(stockCard.totalCount / pageSize));
  }, [stockCard]);

  const movements = stockCard?.items ?? [];

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-6xl">
        <DialogHeader>
          <DialogTitle>Stock card</DialogTitle>
          <DialogDescription>
            Receipts, issuances, adjustments, and transfers for{" "}
            {item.itemCode} — {item.itemName}.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-2">
            <Label htmlFor="stock-card-start">Start date</Label>
            <Input
              id="stock-card-start"
              type="date"
              value={startDate}
              onChange={(event) => {
                setStartDate(event.target.value);
                setPage(1);
              }}
              className="h-10"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="stock-card-end">End date</Label>
            <Input
              id="stock-card-end"
              type="date"
              value={endDate}
              onChange={(event) => {
                setEndDate(event.target.value);
                setPage(1);
              }}
              className="h-10"
            />
          </div>
        </div>

        {stockCardQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading stock card...
          </div>
        ) : stockCardQuery.isError ? (
          <div className="space-y-4 py-6 text-center">
            <p className="font-medium">Unable to load the stock card</p>
            <p className="text-sm text-muted-foreground">
              {getInventoryErrorMessage(
                stockCardQuery.error,
                "An unexpected error occurred.",
              )}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void stockCardQuery.refetch()}
              className="h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {stockCard && (
              <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  <p>
                    <span className="text-muted-foreground">Stock number: </span>
                    <span className="font-medium">
                      {stockCard.item.stockNumber}
                    </span>
                  </p>
                  <p>
                    <span className="text-muted-foreground">Item code: </span>
                    <span className="font-medium">
                      {stockCard.item.itemCode}
                    </span>
                  </p>
                  <p>
                    <span className="text-muted-foreground">Unit: </span>
                    <span className="font-medium">
                      {stockCard.item.unitOfMeasureName ?? "—"}
                    </span>
                  </p>
                  <p>
                    <span className="text-muted-foreground">Reorder point: </span>
                    <span className="font-medium">
                      {formatInventoryQuantity(stockCard.item.reorderPoint)}
                    </span>
                  </p>
                </div>
              </div>
            )}

            {movements.length === 0 ? (
              <div className="flex flex-col items-center py-12 text-center">
                <p className="font-medium">No stock card movements</p>
                <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                  {startDate || endDate
                    ? "No movements fall within the selected date range."
                    : "Receiving, issuing, adjusting, or transferring this item will create a movement here."}
                </p>
              </div>
            ) : (
              <div className="max-h-[55vh] overflow-auto rounded-lg border border-border">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-muted/80 text-xs uppercase tracking-wide text-muted-foreground backdrop-blur">
                    <tr>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                        Date
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                        Type
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                        Reference
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                        Received
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                        Issued
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                        Adjusted
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                        Running balance
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                        Remarks
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-border">
                    {movements.map((movement, index) => (
                      <tr
                        key={`${movement.transactionDateUtc}-${movement.referenceNumber ?? "none"}-${index}`}
                        className="hover:bg-muted/30"
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {formatDateTime(movement.transactionDateUtc)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <TransactionTypeBadge
                            type={movement.transactionType}
                          />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {movement.referenceNumber || "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          {movement.receiptQuantity
                            ? formatInventoryQuantity(movement.receiptQuantity)
                            : "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          {movement.issuanceQuantity
                            ? formatInventoryQuantity(movement.issuanceQuantity)
                            : "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          {movement.adjustmentQuantity
                            ? formatSignedQuantity(movement.adjustmentQuantity)
                            : "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-medium">
                          {formatInventoryQuantity(movement.runningBalance)}
                        </td>
                        <td
                          className="max-w-xs truncate px-4 py-3 text-muted-foreground"
                          title={movement.remarks ?? ""}
                        >
                          {movement.remarks || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {stockCard && stockCard.totalCount > 0 && (
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">
                  Page {stockCard.page} of {totalPages} —{" "}
                  {stockCard.totalCount} movement
                  {stockCard.totalCount === 1 ? "" : "s"}
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    disabled={page <= 1 || stockCardQuery.isFetching}
                    className="h-9 px-3"
                  >
                    <ChevronLeft className="size-4" aria-hidden="true" />
                    Previous
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setPage((current) =>
                        Math.min(totalPages, current + 1),
                      )
                    }
                    disabled={page >= totalPages || stockCardQuery.isFetching}
                    className="h-9 px-3"
                  >
                    Next
                    <ChevronRight className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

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
