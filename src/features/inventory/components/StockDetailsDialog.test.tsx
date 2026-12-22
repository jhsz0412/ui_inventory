import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import StockDetailsDialog from "@/features/inventory/components/StockDetailsDialog";
import type { InventoryStockBalanceSummary } from "@/features/inventory/types/inventory-stock";

vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({
    permissions: new Set<string>(),
    hasPermission: () => false,
    hasAnyPermission: () => false,
    hasAllPermissions: () => false,
  }),
}));

vi.mock("@/features/inventory/hooks/use-inventory-stock", () => ({
  useInventoryStockBalance: () => ({
    data: {
      quantityOnHand: 20,
      lastUpdatedUtc: "2026-01-01T00:00:00Z",
    },
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useInventoryLocationStockBalances: () => ({
    data: [],
    isFetching: false,
    isError: false,
  }),
}));

vi.mock("@/features/inventory/hooks/use-storage-locations", () => ({
  useStorageLocations: () => ({ data: [] }),
}));

const item: InventoryStockBalanceSummary = {
  inventoryItemId: "item-1",
  itemCode: "FLR-001",
  stockNumber: "000001",
  itemName: "Flour",
  quantityOnHand: 20,
  reorderLevel: 5,
  isActive: true,
  lastUpdatedUtc: "2026-01-01T00:00:00Z",
  status: "InStock",
};

describe("StockDetailsDialog", () => {
  it("displays the stock number barcode value", () => {
    render(<StockDetailsDialog item={item} onClose={vi.fn()} />);

    expect(screen.getByText("Stock number (barcode)")).toBeTruthy();
    expect(screen.getAllByText("000001").length).toBeGreaterThan(0);
  });

  it("switches between the overview and locations tabs", () => {
    render(<StockDetailsDialog item={item} onClose={vi.fn()} />);

    expect(screen.getByText("Last updated")).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: "Locations" }));

    expect(screen.getByText("Stock by storage location")).toBeTruthy();
    expect(
      screen.getByText("No storage location has received this item yet."),
    ).toBeTruthy();
  });

  it("renders and invokes the provided quick actions", () => {
    const callbacks = {
      onReceive: vi.fn(),
      onIssue: vi.fn(),
      onAdjust: vi.fn(),
      onTransfer: vi.fn(),
      onHistory: vi.fn(),
      onStockCard: vi.fn(),
      onPrintLabel: vi.fn(),
    };

    render(
      <StockDetailsDialog item={item} onClose={vi.fn()} {...callbacks} />,
    );

    const actions: Array<[string, ReturnType<typeof vi.fn>]> = [
      ["Receive", callbacks.onReceive],
      ["Issue", callbacks.onIssue],
      ["Adjust", callbacks.onAdjust],
      ["Transfer", callbacks.onTransfer],
      ["History", callbacks.onHistory],
      ["Stock card", callbacks.onStockCard],
      ["Print label", callbacks.onPrintLabel],
    ];

    for (const [label, callback] of actions) {
      fireEvent.click(screen.getByRole("button", { name: label }));
      expect(callback).toHaveBeenCalledTimes(1);
    }
  });

  it("omits quick actions that are not permitted", () => {
    render(
      <StockDetailsDialog
        item={item}
        onClose={vi.fn()}
        onHistory={vi.fn()}
        onPrintLabel={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "History" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Print label" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Receive" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Issue" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Adjust" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Transfer" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Stock card" })).toBeNull();
  });
});
