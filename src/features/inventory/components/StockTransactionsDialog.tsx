import { LoaderCircle } from "lucide-react";

import { useInventoryStockTransactions } from "@/features/inventory/hooks/use-inventory-stock";
import type {
  InventoryStockBalanceSummary,
  InventoryStockTransactionType,
} from "@/features/inventory/types/inventory-stock";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import { formatInventoryQuantity } from "@/features/inventory/utils/quantity";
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
import { cn } from "@/lib/utils";

type StockTransactionsDialogProps = {
  item: InventoryStockBalanceSummary;
  onClose: () => void;
};

const transactionTypeLabels: Record<
  InventoryStockTransactionType,
  string
> = {
  1: "Stock In",
  2: "Stock Out",
  3: "Adjustment",
};

const transactionTypeStyles: Record<
  InventoryStockTransactionType,
  string
> = {
  1: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  2: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  3: "bg-muted text-muted-foreground",
};

function TransactionTypeBadge({
  type,
}: {
  type: InventoryStockTransactionType;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
        transactionTypeStyles[type],
      )}
    >
      {transactionTypeLabels[type]}
    </span>
  );
}

export default function StockTransactionsDialog({
  item,
  onClose,
}: StockTransactionsDialogProps) {
  const transactionsQuery = useInventoryStockTransactions(
    item.inventoryItemId,
  );
  const transactions = transactionsQuery.data ?? [];

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-5xl">
        <DialogHeader>
          <DialogTitle>Stock transaction history</DialogTitle>
          <DialogDescription>
            Read-only history of stock movements for {item.itemCode} —{" "}
            {item.itemName}.
          </DialogDescription>
        </DialogHeader>

        {transactionsQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading transaction history...
          </div>
        ) : transactionsQuery.isError ? (
          <div className="space-y-4 py-6 text-center">
            <p className="font-medium">Unable to load transaction history</p>
            <p className="text-sm text-muted-foreground">
              {getInventoryErrorMessage(
                transactionsQuery.error,
                "An unexpected error occurred.",
              )}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void transactionsQuery.refetch()}
              className="h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : transactions.length === 0 ? (
          <div className="flex flex-col items-center py-12 text-center">
            <p className="font-medium">No stock transactions yet</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Receiving, issuing, or adjusting this item will create a
              transaction record here.
            </p>
          </div>
        ) : (
          <div className="max-h-[60vh] overflow-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-muted/80 text-xs uppercase tracking-wide text-muted-foreground backdrop-blur">
                <tr>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Transaction date
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Type
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Quantity changed
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Previous balance
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    New balance
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Reference number
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Remarks
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {transactions.map((transaction) => (
                  <tr key={transaction.id} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDateTime(transaction.createdAtUtc)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <TransactionTypeBadge
                        type={transaction.transactionType}
                      />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatInventoryQuantity(transaction.quantity)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatInventoryQuantity(transaction.quantityBefore)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {formatInventoryQuantity(transaction.quantityAfter)}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {transaction.referenceNumber || "—"}
                    </td>
                    <td
                      className="max-w-xs truncate px-4 py-3 text-muted-foreground"
                      title={transaction.remarks ?? ""}
                    >
                      {transaction.remarks || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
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
