import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Lock,
  Package,
  PackagePlus,
  Search,
} from "lucide-react";

import AdjustStockDialog from "@/features/inventory/components/AdjustStockDialog";
import BarcodeLabelDialog from "@/features/inventory/components/BarcodeLabelDialog";
import CreateStockDialog from "@/features/inventory/components/CreateStockDialog";
import InventorySpreadsheetActions from "@/features/inventory/components/InventorySpreadsheetActions";
import IssueStockDialog from "@/features/inventory/components/IssueStockDialog";
import ReceiveStockDialog from "@/features/inventory/components/ReceiveStockDialog";
import StockBarcodeScanner from "@/features/inventory/components/StockBarcodeScanner";
import StockCardDialog from "@/features/inventory/components/StockCardDialog";
import StockDetailsDialog from "@/features/inventory/components/StockDetailsDialog";
import StockRowActionsMenu from "@/features/inventory/components/StockRowActionsMenu";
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
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type StockStatusFilter = "all" | InventoryStockStatus;

type StockSortKey =
  | "stockNumber"
  | "itemName"
  | "quantityOnHand"
  | "reorderLevel"
  | "status"
  | "lastUpdatedUtc";

type SortDirection = "asc" | "desc";

const pageSize = 10;

const statusSortRank: Record<InventoryStockStatus, number> = {
  OutOfStock: 0,
  LowStock: 1,
  InStock: 2,
};

function SortableHeader({
  label,
  sortKey,
  activeSortKey,
  direction,
  onSort,
  className,
}: {
  label: string;
  sortKey: StockSortKey;
  activeSortKey: StockSortKey;
  direction: SortDirection;
  onSort: (key: StockSortKey) => void;
  className?: string;
}) {
  const isActive = activeSortKey === sortKey;

  return (
    <th
      scope="col"
      className={cn(
        "whitespace-nowrap px-4 py-3 font-medium",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground"
        aria-label={`Sort by ${label}`}
      >
        {label}
        {isActive ? (
          direction === "asc" ? (
            <ArrowUp className="size-3.5" aria-hidden="true" />
          ) : (
            <ArrowDown className="size-3.5" aria-hidden="true" />
          )
        ) : (
          <ArrowUpDown
            className="size-3.5 text-muted-foreground/50"
            aria-hidden="true"
          />
        )}
      </button>
    </th>
  );
}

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
  const [sortKey, setSortKey] = useState<StockSortKey>("stockNumber");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [page, setPage] = useState(1);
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
  const [barcodeLabelItem, setBarcodeLabelItem] =
    useState<InventoryStockBalanceSummary | null>(null);
  const [successMessage, setSuccessMessage] = useState("");
  const scannerInputRef = useRef<HTMLInputElement | null>(null);
  const returnFocusToScannerRef = useRef(false);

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

  const visibleSummaries = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = summaries.filter((summary) => {
      if (statusFilter !== "all" && summary.status !== statusFilter) {
        return false;
      }

      if (!query) return true;

      return (
        summary.itemCode.toLowerCase().includes(query) ||
        summary.stockNumber.toLowerCase().includes(query) ||
        summary.itemName.toLowerCase().includes(query)
      );
    });

    return [...filtered].sort((left, right) => {
      let result = 0;

      switch (sortKey) {
        case "stockNumber":
          result = left.stockNumber.localeCompare(right.stockNumber, undefined, {
            numeric: true,
          });
          break;
        case "itemName":
          result = left.itemName.localeCompare(right.itemName);
          break;
        case "quantityOnHand":
          result = left.quantityOnHand - right.quantityOnHand;
          break;
        case "reorderLevel":
          result = left.reorderLevel - right.reorderLevel;
          break;
        case "status":
          result = statusSortRank[left.status] - statusSortRank[right.status];
          break;
        case "lastUpdatedUtc": {
          const leftTime = left.lastUpdatedUtc
            ? Date.parse(left.lastUpdatedUtc)
            : 0;
          const rightTime = right.lastUpdatedUtc
            ? Date.parse(right.lastUpdatedUtc)
            : 0;
          result = leftTime - rightTime;
          break;
        }
      }

      return sortDirection === "asc" ? result : -result;
    });
  }, [search, sortDirection, sortKey, statusFilter, summaries]);

  const totalPages = Math.max(
    1,
    Math.ceil(visibleSummaries.length / pageSize),
  );
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * pageSize;
  const pagedSummaries = visibleSummaries.slice(
    pageStart,
    pageStart + pageSize,
  );
  const hasFilters = search.trim() !== "" || statusFilter !== "all";
  const statusTabs: Array<{
    value: StockStatusFilter;
    label: string;
    count: number;
  }> = [
    { value: "all", label: "All", count: counts.total },
    { value: "InStock", label: "In stock", count: counts.inStock },
    { value: "LowStock", label: "Low stock", count: counts.lowStock },
    { value: "OutOfStock", label: "Out of stock", count: counts.outOfStock },
  ];

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(1);
  }

  function handleStatusChange(value: StockStatusFilter) {
    setStatusFilter(value);
    setPage(1);
  }

  function handleSort(key: StockSortKey) {
    if (key === sortKey) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }

    setPage(1);
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setPage(1);
  }

  function returnFocusToScanner() {
    if (!returnFocusToScannerRef.current) return;

    returnFocusToScannerRef.current = false;
    window.setTimeout(() => {
      scannerInputRef.current?.focus();
    }, 0);
  }

  function handleBarcodeFound(stock: InventoryStockBalanceSummary) {
    returnFocusToScannerRef.current = true;
    setDetailsItem(stock);
  }

  function handleCreateSuccess() {
    setIsCreateOpen(false);
    setSuccessMessage("Stock created successfully.");
  }

  function handleReceiveSuccess() {
    setReceiveItem(null);
    setSuccessMessage("Stock received successfully.");
    returnFocusToScanner();
  }

  function handleIssueSuccess() {
    setIssueItem(null);
    setSuccessMessage("Stock issued successfully.");
    returnFocusToScanner();
  }

  function handleAdjustSuccess() {
    setAdjustItem(null);
    setSuccessMessage("Stock quantity adjusted successfully.");
    returnFocusToScanner();
  }

  function handleTransferSuccess() {
    setTransferItem(null);
    setSuccessMessage("Stock transferred successfully.");
    returnFocusToScanner();
  }

  function closeDetailsDialog() {
    setDetailsItem(null);
    returnFocusToScanner();
  }

  function closeReceiveDialog() {
    setReceiveItem(null);
    returnFocusToScanner();
  }

  function closeIssueDialog() {
    setIssueItem(null);
    returnFocusToScanner();
  }

  function closeAdjustDialog() {
    setAdjustItem(null);
    returnFocusToScanner();
  }

  function closeTransferDialog() {
    setTransferItem(null);
    returnFocusToScanner();
  }

  function closeHistoryDialog() {
    setHistoryItem(null);
    returnFocusToScanner();
  }

  function closeStockCardDialog() {
    setStockCardItem(null);
    returnFocusToScanner();
  }

  function closeBarcodeLabelDialog() {
    setBarcodeLabelItem(null);
    returnFocusToScanner();
  }

  function openDetailsFromRow(item: InventoryStockBalanceSummary) {
    returnFocusToScannerRef.current = false;
    setDetailsItem(item);
  }

  function openLabelFromRow(item: InventoryStockBalanceSummary) {
    returnFocusToScannerRef.current = false;
    setBarcodeLabelItem(item);
  }

  function openActionFromDetails(
    item: InventoryStockBalanceSummary,
    action:
      | "receive"
      | "issue"
      | "adjust"
      | "transfer"
      | "history"
      | "stockCard",
  ) {
    setDetailsItem(null);

    switch (action) {
      case "receive":
        setReceiveItem(item);
        break;
      case "issue":
        setIssueItem(item);
        break;
      case "adjust":
        setAdjustItem(item);
        break;
      case "transfer":
        setTransferItem(item);
        break;
      case "history":
        setHistoryItem(item);
        break;
      case "stockCard":
        setStockCardItem(item);
        break;
    }
  }

  function openLabelFromDetails(item: InventoryStockBalanceSummary) {
    setDetailsItem(null);
    setBarcodeLabelItem(item);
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
    <section className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">INVENTORY</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Inventory Stock
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Scan, search, and manage stock from one workspace. Open a row to
            see locations and stock actions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canReceive && (
            <Button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="h-10 gap-2 px-4"
            >
              <PackagePlus className="size-4" aria-hidden="true" />
              Add stock
            </Button>
          )}

          <InventorySpreadsheetActions
            resource="stock"
            filters={{ search, status: statusFilter }}
            canExport={hasPermission(INVENTORY_PERMISSIONS.stockRead)}
            canImport={
              hasPermission(INVENTORY_PERMISSIONS.stockRead) && canReceive
            }
            onRefresh={() => void stockQuery.refetch()}
            isRefreshing={stockQuery.isFetching}
            onSuccess={setSuccessMessage}
          />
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

      <div className="rounded-xl border border-border bg-card">
        <div className="space-y-4 border-b border-border p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <StockBarcodeScanner
                compact
                onFound={handleBarcodeFound}
                inputRef={scannerInputRef}
              />

              <div className="relative">
                <label htmlFor="stock-search" className="sr-only">
                  Search stock by item code, stock number, or item name
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="stock-search"
                  type="search"
                  value={search}
                  onChange={(event) =>
                    handleSearchChange(event.target.value)
                  }
                  placeholder="Search code, stock no., or name..."
                  className="h-10 pl-9 sm:w-72"
                />
              </div>
            </div>

            {hasFilters && (
              <Button
                type="button"
                variant="ghost"
                onClick={clearFilters}
                className="h-9 self-start px-3 text-muted-foreground"
              >
                Clear filters
              </Button>
            )}
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              className="flex flex-wrap items-center gap-1.5"
              aria-label="Filter by stock status"
            >
              {statusTabs.map((tab) => {
                const isSelected = statusFilter === tab.value;

                return (
                  <button
                    key={tab.value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleStatusChange(tab.value)}
                    className={cn(
                      "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors",
                      isSelected
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {tab.label}
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[11px]",
                        isSelected
                          ? "bg-primary/15 text-primary"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {stockQuery.isSuccess ? tab.count : "—"}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="text-sm text-muted-foreground">
              {stockQuery.isPending
                ? "Loading stock..."
                : `${visibleSummaries.length} of ${summaries.length} items`}
            </p>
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
        ) : visibleSummaries.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Package className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters
                ? "No matching stock items"
                : "No inventory items yet"}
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
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <SortableHeader
                      label="Stock No."
                      sortKey="stockNumber"
                      activeSortKey={sortKey}
                      direction={sortDirection}
                      onSort={handleSort}
                    />
                    <SortableHeader
                      label="Item"
                      sortKey="itemName"
                      activeSortKey={sortKey}
                      direction={sortDirection}
                      onSort={handleSort}
                    />
                    <SortableHeader
                      label="On hand"
                      sortKey="quantityOnHand"
                      activeSortKey={sortKey}
                      direction={sortDirection}
                      onSort={handleSort}
                    />
                    <SortableHeader
                      label="Reorder"
                      sortKey="reorderLevel"
                      activeSortKey={sortKey}
                      direction={sortDirection}
                      onSort={handleSort}
                    />
                    <SortableHeader
                      label="Stock status"
                      sortKey="status"
                      activeSortKey={sortKey}
                      direction={sortDirection}
                      onSort={handleSort}
                    />
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      Item status
                    </th>
                    <SortableHeader
                      label="Last updated"
                      sortKey="lastUpdatedUtc"
                      activeSortKey={sortKey}
                      direction={sortDirection}
                      onSort={handleSort}
                    />
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 text-right font-medium"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-border">
                  {pagedSummaries.map((summary) => (
                    <tr
                      key={summary.inventoryItemId}
                      onClick={() => openDetailsFromRow(summary)}
                      className="cursor-pointer hover:bg-muted/40"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">
                        {summary.stockNumber}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{summary.itemName}</div>
                        <div className="text-xs text-muted-foreground">
                          {summary.itemCode}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium">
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
                      <td
                        className="whitespace-nowrap px-4 py-3"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <div className="flex justify-end">
                          <StockRowActionsMenu
                            itemName={summary.itemName}
                            isActive={summary.isActive}
                            canReceive={canReceive}
                            canIssue={canIssue}
                            canAdjust={canAdjust}
                            canTransfer={canTransfer}
                            canReadStockCard={canReadStockCard}
                            onViewDetails={() =>
                              openDetailsFromRow(summary)
                            }
                            onReceive={() => setReceiveItem(summary)}
                            onIssue={() => setIssueItem(summary)}
                            onAdjust={() => setAdjustItem(summary)}
                            onTransfer={() => setTransferItem(summary)}
                            onHistory={() => setHistoryItem(summary)}
                            onStockCard={() => setStockCardItem(summary)}
                            onPrintLabel={() => openLabelFromRow(summary)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Showing {pageStart + 1}–
                {Math.min(pageStart + pageSize, visibleSummaries.length)} of{" "}
                {visibleSummaries.length} items
              </p>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setPage((current) => Math.max(1, current - 1))
                  }
                  disabled={currentPage <= 1}
                  className="h-9 px-3"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  Previous
                </Button>
                <span className="text-sm text-muted-foreground">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setPage((current) =>
                      Math.min(totalPages, current + 1),
                    )
                  }
                  disabled={currentPage >= totalPages}
                  className="h-9 px-3"
                >
                  Next
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </>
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
          onClose={closeDetailsDialog}
          onReceive={
            detailsItem.isActive && canReceive
              ? () => openActionFromDetails(detailsItem, "receive")
              : undefined
          }
          onIssue={
            detailsItem.isActive && canIssue
              ? () => openActionFromDetails(detailsItem, "issue")
              : undefined
          }
          onAdjust={
            detailsItem.isActive && canAdjust
              ? () => openActionFromDetails(detailsItem, "adjust")
              : undefined
          }
          onTransfer={
            detailsItem.isActive && canTransfer
              ? () => openActionFromDetails(detailsItem, "transfer")
              : undefined
          }
          onHistory={() => openActionFromDetails(detailsItem, "history")}
          onStockCard={
            canReadStockCard
              ? () => openActionFromDetails(detailsItem, "stockCard")
              : undefined
          }
          onPrintLabel={() => openLabelFromDetails(detailsItem)}
        />
      )}

      {barcodeLabelItem && (
        <BarcodeLabelDialog
          item={barcodeLabelItem}
          onClose={closeBarcodeLabelDialog}
        />
      )}

      {receiveItem && (
        <ReceiveStockDialog
          item={receiveItem}
          onClose={closeReceiveDialog}
          onSuccess={handleReceiveSuccess}
        />
      )}

      {issueItem && (
        <IssueStockDialog
          item={issueItem}
          onClose={closeIssueDialog}
          onSuccess={handleIssueSuccess}
        />
      )}

      {adjustItem && (
        <AdjustStockDialog
          item={adjustItem}
          onClose={closeAdjustDialog}
          onSuccess={handleAdjustSuccess}
        />
      )}

      {transferItem && (
        <TransferStockDialog
          item={transferItem}
          onClose={closeTransferDialog}
          onSuccess={handleTransferSuccess}
        />
      )}

      {historyItem && (
        <StockTransactionsDialog
          item={historyItem}
          onClose={closeHistoryDialog}
        />
      )}

      {stockCardItem && (
        <StockCardDialog
          item={stockCardItem}
          onClose={closeStockCardDialog}
        />
      )}
    </section>
  );
}
