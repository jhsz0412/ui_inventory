import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  BookOpen,
  CheckCircle2,
  Eye,
  History,
  LoaderCircle,
  Lock,
  Package,
  PackageCheck,
  PackageX,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  TriangleAlert,
} from "lucide-react";

import AdjustStockDialog from "@/features/inventory/components/AdjustStockDialog";
import CreateStockDialog from "@/features/inventory/components/CreateStockDialog";
import IssueStockDialog from "@/features/inventory/components/IssueStockDialog";
import ReceiveStockDialog from "@/features/inventory/components/ReceiveStockDialog";
import StockCardDialog from "@/features/inventory/components/StockCardDialog";
import StockDetailsDialog from "@/features/inventory/components/StockDetailsDialog";
import StockStatusBadge from "@/features/inventory/components/StockStatusBadge";
import StockTransactionsDialog from "@/features/inventory/components/StockTransactionsDialog";
import TransferStockDialog from "@/features/inventory/components/TransferStockDialog";
import { useInventoryStockSummaries } from "@/features/inventory/hooks/use-inventory-stock";
import {
  INVENTORY_PERMISSIONS,
  INVENTORY_STOCK_TRANSFER_PERMISSIONS,
} from "@/features/inventory/permissions";
import type {
  InventoryStockBalanceSummary,
  InventoryStockStatus,
} from "@/features/inventory/types/inventory-stock";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import { formatInventoryQuantity } from "@/features/inventory/utils/quantity";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import StatCard from "@/features/organization/shared/components/StatCard";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type StockStatusFilter = "all" | InventoryStockStatus;

const filterSelectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto";

export default function InventoryStockPage() {
  const { hasPermission, hasAllPermissions } = usePermissions();
  const canRead = hasPermission(INVENTORY_PERMISSIONS.stockRead);
  const canReceive = hasPermission(INVENTORY_PERMISSIONS.stockReceive);
  const canIssue = hasPermission(INVENTORY_PERMISSIONS.stockIssue);
  const canAdjust = hasPermission(INVENTORY_PERMISSIONS.stockAdjust);
  const canTransfer = hasAllPermissions(
    INVENTORY_STOCK_TRANSFER_PERMISSIONS,
  );
  const canReadStockCard = hasPermission(
    INVENTORY_PERMISSIONS.stockCardRead,
  );

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StockStatusFilter>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [detailsItem, setDetailsItem] =
    useState<InventoryStockBalanceSummary | null>(null);
  const [receiveItem, setReceiveItem] =
    useState<InventoryStockBalanceSummary | null>(null);
  const [issueItem, setIssueItem] =
    useState<InventoryStockBalanceSummary | null>(null);
  const [adjustItem, setAdjustItem] =
    useState<InventoryStockBalanceSummary | null>(null);
  const [transferItem, setTransferItem] =
    useState<InventoryStockBalanceSummary | null>(null);
  const [historyItem, setHistoryItem] =
    useState<InventoryStockBalanceSummary | null>(null);
  const [stockCardItem, setStockCardItem] =
    useState<InventoryStockBalanceSummary | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const stockQuery = useInventoryStockSummaries({ enabled: canRead });
  const summaries = useMemo(() => stockQuery.data ?? [], [stockQuery.data]);

  const counts = useMemo(() => {
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;

    for (const summary of summaries) {
      if (summary.status === "InStock") {
        inStock += 1;
      } else if (summary.status === "LowStock") {
        lowStock += 1;
      } else if (summary.status === "OutOfStock") {
        outOfStock += 1;
      }
    }

    return {
      total: summaries.length,
      inStock,
      lowStock,
      outOfStock,
    };
  }, [summaries]);

  const filteredSummaries = useMemo(() => {
    const query = search.trim().toLowerCase();

    return summaries.filter((summary) => {
      if (statusFilter !== "all" && summary.status !== statusFilter) {
        return false;
      }

      if (!query) return true;

      return (
        summary.itemCode.toLowerCase().includes(query) ||
        summary.itemName.toLowerCase().includes(query)
      );
    });
  }, [summaries, search, statusFilter]);

  const hasFilters = search.trim() !== "" || statusFilter !== "all";

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
  }

  function handleCreateSuccess() {
    setIsCreateOpen(false);
    setSuccessMessage("Stock created successfully.");
  }

  function handleReceiveSuccess() {
    setReceiveItem(null);
    setSuccessMessage("Stock received successfully.");
  }

  function handleIssueSuccess() {
    setIssueItem(null);
    setSuccessMessage("Stock issued successfully.");
  }

  function handleAdjustSuccess() {
    setAdjustItem(null);
    setSuccessMessage("Stock quantity adjusted successfully.");
  }

  function handleTransferSuccess() {
    setTransferItem(null);
    setSuccessMessage("Stock transferred successfully.");
  }

  const loadErrorMessage = stockQuery.isError
    ? getInventoryErrorMessage(
        stockQuery.error,
        "Unable to load inventory stock.",
      )
    : "";

  if (!canRead) {
    return (
      <section className="space-y-6">
        <div>
          <p className="text-sm font-medium text-primary">INVENTORY</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Inventory Stock
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Monitor inventory quantities and manage stock movements.
          </p>
        </div>

        <div className="flex flex-col items-center rounded-xl border border-border bg-card p-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-medium">
            You do not have permission to view inventory stock
          </p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Ask an administrator to grant the inventory.stock.read permission to
            access this page.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">INVENTORY</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Inventory Stock
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Monitor inventory quantities and manage stock movements.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canReceive && (
            <Button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="h-10 px-4"
            >
              <Plus className="size-4" aria-hidden="true" />
              New stock
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => void stockQuery.refetch()}
            disabled={stockQuery.isFetching}
            className="h-10 px-4"
          >
            <RefreshCw
              className={cn(
                "size-4",
                stockQuery.isFetching && "animate-spin",
              )}
              aria-hidden="true"
            />
            {stockQuery.isFetching ? "Refreshing..." : "Refresh"}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total inventory items"
          value={stockQuery.isSuccess ? counts.total : "—"}
          icon={Package}
        />
        <StatCard
          label="In stock"
          value={stockQuery.isSuccess ? counts.inStock : "—"}
          icon={PackageCheck}
          valueClassName="text-emerald-700 dark:text-emerald-400"
        />
        <StatCard
          label="Low stock"
          value={stockQuery.isSuccess ? counts.lowStock : "—"}
          icon={TriangleAlert}
          valueClassName="text-amber-700 dark:text-amber-400"
        />
        <StatCard
          label="Out of stock"
          value={stockQuery.isSuccess ? counts.outOfStock : "—"}
          icon={PackageX}
          valueClassName="text-destructive"
        />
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

      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-semibold">Stock overview</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {stockQuery.isPending
                  ? "Loading stock..."
                  : `${filteredSummaries.length} of ${summaries.length} items`}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative">
                <label htmlFor="stock-search" className="sr-only">
                  Search stock by item code or item name
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="stock-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search code or item name..."
                  className="h-10 pl-9 sm:w-72"
                />
              </div>

              <div>
                <label htmlFor="stock-status-filter" className="sr-only">
                  Filter stock by status
                </label>
                <select
                  id="stock-status-filter"
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(
                      event.target.value as StockStatusFilter,
                    )
                  }
                  className={filterSelectClassName}
                >
                  <option value="all">All statuses</option>
                  <option value="InStock">In Stock</option>
                  <option value="LowStock">Low Stock</option>
                  <option value="OutOfStock">Out of Stock</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {stockQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading inventory stock...
          </div>
        ) : stockQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load inventory stock</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void stockQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : filteredSummaries.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Package className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters ? "No matching stock items" : "No inventory items yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try adjusting your search or stock status filter."
                : "Create inventory items to begin tracking stock balances."}
            </p>
            {hasFilters && (
              <Button
                type="button"
                variant="outline"
                onClick={clearFilters}
                className="mt-4 h-10 px-4"
              >
                Clear filters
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
                    Quantity on hand
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Reorder level
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Stock status
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Item status
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Last updated
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filteredSummaries.map((summary) => (
                  <tr key={summary.inventoryItemId} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {summary.itemCode}
                    </td>
                    <td className="px-4 py-3">{summary.itemName}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatInventoryQuantity(summary.quantityOnHand)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatInventoryQuantity(summary.reorderLevel)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StockStatusBadge status={summary.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge isActive={summary.isActive} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {summary.lastUpdatedUtc
                        ? formatDateTime(summary.lastUpdatedUtc)
                        : "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setDetailsItem(summary)}
                          aria-label={`View stock details for ${summary.itemName}`}
                          title="View stock details"
                          className="text-muted-foreground"
                        >
                          <Eye className="size-4" aria-hidden="true" />
                        </Button>

                        {summary.isActive && canReceive && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setReceiveItem(summary)}
                            aria-label={`Receive stock for ${summary.itemName}`}
                            title="Receive stock"
                            className="text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400"
                          >
                            <ArrowDownToLine
                              className="size-4"
                              aria-hidden="true"
                            />
                          </Button>
                        )}

                        {summary.isActive && canIssue && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setIssueItem(summary)}
                            aria-label={`Issue stock for ${summary.itemName}`}
                            title="Issue stock"
                            className="text-blue-700 hover:bg-blue-500/10 hover:text-blue-700 dark:text-blue-400"
                          >
                            <ArrowUpFromLine
                              className="size-4"
                              aria-hidden="true"
                            />
                          </Button>
                        )}

                        {summary.isActive && canAdjust && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setAdjustItem(summary)}
                            aria-label={`Adjust stock for ${summary.itemName}`}
                            title="Adjust stock"
                            className="text-amber-700 hover:bg-amber-500/10 hover:text-amber-700 dark:text-amber-400"
                          >
                            <SlidersHorizontal
                              className="size-4"
                              aria-hidden="true"
                            />
                          </Button>
                        )}

                        {summary.isActive && canTransfer && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setTransferItem(summary)}
                            aria-label={`Transfer stock for ${summary.itemName}`}
                            title="Transfer stock between locations"
                            className="text-violet-700 hover:bg-violet-500/10 hover:text-violet-700 dark:text-violet-400"
                          >
                            <ArrowLeftRight
                              className="size-4"
                              aria-hidden="true"
                            />
                          </Button>
                        )}

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => setHistoryItem(summary)}
                          aria-label={`View stock history for ${summary.itemName}`}
                          title="View transaction history"
                          className="text-muted-foreground"
                        >
                          <History className="size-4" aria-hidden="true" />
                        </Button>

                        {canReadStockCard && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setStockCardItem(summary)}
                            aria-label={`View stock card for ${summary.itemName}`}
                            title="View stock card"
                            className="text-muted-foreground"
                          >
                            <BookOpen className="size-4" aria-hidden="true" />
                          </Button>
                        )}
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
        <CreateStockDialog
          onClose={() => setIsCreateOpen(false)}
          onSuccess={handleCreateSuccess}
        />
      )}

      {detailsItem && (
        <StockDetailsDialog
          item={detailsItem}
          onClose={() => setDetailsItem(null)}
        />
      )}

      {receiveItem && (
        <ReceiveStockDialog
          item={receiveItem}
          onClose={() => setReceiveItem(null)}
          onSuccess={handleReceiveSuccess}
        />
      )}

      {issueItem && (
        <IssueStockDialog
          item={issueItem}
          onClose={() => setIssueItem(null)}
          onSuccess={handleIssueSuccess}
        />
      )}

      {adjustItem && (
        <AdjustStockDialog
          item={adjustItem}
          onClose={() => setAdjustItem(null)}
          onSuccess={handleAdjustSuccess}
        />
      )}

      {transferItem && (
        <TransferStockDialog
          item={transferItem}
          onClose={() => setTransferItem(null)}
          onSuccess={handleTransferSuccess}
        />
      )}

      {historyItem && (
        <StockTransactionsDialog
          item={historyItem}
          onClose={() => setHistoryItem(null)}
        />
      )}

      {stockCardItem && (
        <StockCardDialog
          item={stockCardItem}
          onClose={() => setStockCardItem(null)}
        />
      )}
    </section>
  );
}
