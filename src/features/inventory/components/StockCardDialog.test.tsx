import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import StockCardDialog from "@/features/inventory/components/StockCardDialog";
import type { InventoryStockBalanceSummary } from "@/features/inventory/types/inventory-stock";

const stockCardState = vi.hoisted(() => ({
  result: {} as Record<string, unknown>,
}));

vi.mock("@/features/inventory/hooks/use-inventory-stock", () => ({
  useInventoryStockCard: () => stockCardState.result,
}));

const item: InventoryStockBalanceSummary = {
  inventoryItemId: "item-1",
  itemCode: "FLR-001",
  stockNumber: "000001",
  itemName: "Flour",
  quantityOnHand: 10,
  reorderLevel: 5,
  isActive: true,
  lastUpdatedUtc: "2026-01-01T00:00:00Z",
  status: "InStock",
};

function renderDialog() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <StockCardDialog item={item} onClose={vi.fn()} />
    </QueryClientProvider>,
  );
}

function successResult(totalCount: number, items: unknown[]) {
  return {
    data: {
      item: {
        stockNumber: "000123",
        itemCode: "FLR-001",
        name: "Flour",
        description: null,
        unitOfMeasureName: "Kilogram",
        reorderPoint: 5,
      },
      page: 1,
      pageSize: 20,
      totalCount,
      items,
    },
    isPending: false,
    isError: false,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
  };
}

describe("StockCardDialog", () => {
  it("shows the backend stock number and an empty state", () => {
    stockCardState.result = successResult(0, []);

    renderDialog();

    expect(screen.getByText("000123")).toBeTruthy();
    expect(screen.getByText("No stock card movements")).toBeTruthy();
  });

  it("renders movements with their running balance", () => {
    stockCardState.result = successResult(1, [
      {
        transactionDateUtc: "2026-01-02T10:00:00Z",
        referenceNumber: "RR-0001",
        transactionType: "StockIn",
        department: null,
        receiptQuantity: 10,
        issuanceQuantity: 0,
        adjustmentQuantity: 0,
        runningBalance: 10,
        remarks: "Initial receipt",
      },
    ]);

    renderDialog();

    expect(screen.getByText("RR-0001")).toBeTruthy();
    expect(screen.getByText("Stock in")).toBeTruthy();
    expect(screen.getByText("Initial receipt")).toBeTruthy();
    expect(screen.getByText(/1 movement/)).toBeTruthy();
  });

  it("shows an error state with a retry action", () => {
    stockCardState.result = {
      data: undefined,
      isPending: false,
      isError: true,
      isFetching: false,
      error: new Error("Boom"),
      refetch: vi.fn(),
    };

    renderDialog();

    expect(screen.getByText("Unable to load the stock card")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });
});
