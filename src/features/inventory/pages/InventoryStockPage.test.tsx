import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import InventoryStockPage from "@/features/inventory/pages/InventoryStockPage";
import type { InventoryStockBalanceSummary } from "@/features/inventory/types/inventory-stock";

const permissionState = vi.hoisted(() => ({
  permissions: new Set<string>(),
}));

const stockState = vi.hoisted(() => ({
  items: [] as InventoryStockBalanceSummary[],
}));

const fixtures = vi.hoisted(() => ({
  summary: {
    inventoryItemId: "item-1",
    itemCode: "FLR-001",
    stockNumber: "000001",
    itemName: "Flour",
    quantityOnHand: 20,
    reorderLevel: 5,
    isActive: true,
    lastUpdatedUtc: "2026-01-01T00:00:00Z",
    status: "InStock",
  },
}));

const lookupState = vi.hoisted(() => ({
  isPending: false,
  isError: false,
  error: null as unknown,
  mutate: vi.fn(),
  reset: vi.fn(),
}));

vi.mock("jsbarcode", () => ({
  default: vi.fn(),
}));

vi.mock("@/features/inventory/hooks/use-stock-location-options", () => ({
  useStockLocationOptions: () => ({
    options: [],
    locations: [],
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({
    permissions: permissionState.permissions,
    hasPermission: (permission: string) =>
      permissionState.permissions.has(permission),
    hasAnyPermission: (required: readonly string[]) =>
      required.some((permission) =>
        permissionState.permissions.has(permission),
      ),
    hasAllPermissions: (required: readonly string[]) =>
      required.every((permission) =>
        permissionState.permissions.has(permission),
      ),
  }),
}));

vi.mock(
  "@/features/inventory/hooks/use-inventory-stock",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@/features/inventory/hooks/use-inventory-stock")
      >();

    return {
      ...actual,
      useInventoryStockSummaries: () => ({
        data: stockState.items,
        isPending: false,
        isError: false,
        isSuccess: true,
        isFetching: false,
        error: null,
        refetch: vi.fn(),
      }),
      useLookupInventoryStockByBarcode: () => lookupState,
      useInventoryStockBalance: () => ({
        data: {
          quantityOnHand: fixtures.summary.quantityOnHand,
          lastUpdatedUtc: fixtures.summary.lastUpdatedUtc,
        },
        isPending: false,
        isError: false,
      }),
      useInventoryLocationStockBalances: () => ({
        data: [],
        isFetching: false,
        isError: false,
      }),
      useInventoryStockTransactions: () => ({
        data: [],
        isPending: false,
        isError: false,
        isFetching: false,
        error: null,
        refetch: vi.fn(),
      }),
    };
  },
);

beforeEach(() => {
  permissionState.permissions = new Set<string>();
  stockState.items = [fixtures.summary as InventoryStockBalanceSummary];
  lookupState.isPending = false;
  lookupState.isError = false;
  lookupState.error = null;
  lookupState.mutate.mockReset();
  lookupState.reset.mockReset();
});

function renderPage() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <InventoryStockPage />
    </QueryClientProvider>,
  );
}

function openRowActions(itemName = "Flour") {
  fireEvent.click(
    screen.getByRole("button", {
      name: new RegExp(`open stock actions for ${itemName}`, "i"),
    }),
  );
}

function getBodyRows() {
  return screen.getAllByRole("row").slice(1);
}

function makeSummary(
  overrides: Partial<InventoryStockBalanceSummary>,
): InventoryStockBalanceSummary {
  return {
    ...(fixtures.summary as InventoryStockBalanceSummary),
    ...overrides,
  };
}

describe("InventoryStockPage permissions", () => {
  it("shows a locked state when stock read is missing", () => {
    renderPage();

    expect(
      screen.getByText(
        "You do not have permission to view inventory stock",
      ),
    ).toBeTruthy();
  });

  it("keeps read-only access while hiding mutation and stock card actions", () => {
    permissionState.permissions = new Set(["inventory.stock.read"]);

    renderPage();

    expect(screen.getByText("FLR-001")).toBeTruthy();

    openRowActions();
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["View details", "View history", "Print barcode label"]);
    expect(
      screen.queryByRole("menuitem", { name: "Receive stock" }),
    ).toBeNull();
    expect(screen.queryByRole("menuitem", { name: "Issue stock" })).toBeNull();
    expect(
      screen.queryByRole("menuitem", { name: "Adjust stock" }),
    ).toBeNull();
    expect(
      screen.queryByRole("menuitem", { name: "Transfer stock" }),
    ).toBeNull();
    expect(
      screen.queryByRole("menuitem", { name: "View stock card" }),
    ).toBeNull();
  });

  it("shows receive, issue, and adjust when the matching permissions are granted", () => {
    permissionState.permissions = new Set([
      "inventory.stock.read",
      "inventory.stock.receive",
      "inventory.stock.issue",
      "inventory.stock.adjust",
    ]);

    renderPage();
    openRowActions();

    expect(
      screen.getByRole("menuitem", { name: "Receive stock" }),
    ).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Issue stock" })).toBeTruthy();
    expect(
      screen.getByRole("menuitem", { name: "Adjust stock" }),
    ).toBeTruthy();
  });

  it("requires both issue and receive to show the transfer action", () => {
    permissionState.permissions = new Set([
      "inventory.stock.read",
      "inventory.stock.issue",
    ]);

    const { unmount } = renderPage();
    openRowActions();

    expect(
      screen.queryByRole("menuitem", { name: "Transfer stock" }),
    ).toBeNull();

    unmount();

    permissionState.permissions = new Set([
      "inventory.stock.read",
      "inventory.stock.issue",
      "inventory.stock.receive",
    ]);

    renderPage();
    openRowActions();

    expect(
      screen.getByRole("menuitem", { name: "Transfer stock" }),
    ).toBeTruthy();
  });

  it("shows Add stock and opening stock import only with the receive permission", () => {
    permissionState.permissions = new Set(["inventory.stock.read"]);

    const { unmount } = renderPage();

    expect(screen.queryByRole("button", { name: "Add stock" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Actions" }));
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["Export", "Refresh"]);

    unmount();

    permissionState.permissions = new Set([
      "inventory.stock.read",
      "inventory.stock.receive",
    ]);

    renderPage();

    expect(screen.getByRole("button", { name: "Add stock" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Actions" }));
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["Import", "Export", "Refresh"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Import" }));
    expect(
      screen.getByRole("dialog", { name: "Import opening stock" }),
    ).toBeTruthy();
  });

  it("shows the stock card action only with the stock card permission", () => {
    permissionState.permissions = new Set(["inventory.stock.read"]);

    const { unmount } = renderPage();
    openRowActions();

    expect(
      screen.queryByRole("menuitem", { name: "View stock card" }),
    ).toBeNull();

    unmount();

    permissionState.permissions = new Set([
      "inventory.stock.read",
      "inventory.stock-card.read",
    ]);

    renderPage();
    openRowActions();

    expect(
      screen.getByRole("menuitem", { name: "View stock card" }),
    ).toBeTruthy();
  });
});

describe("InventoryStockPage barcode scanning", () => {
  it("shows the stock number column and an optional scan input", () => {
    permissionState.permissions = new Set(["inventory.stock.read"]);

    renderPage();

    expect(screen.getByText("000001")).toBeTruthy();
    expect(screen.getByLabelText(/scan stock barcode/i)).toBeTruthy();

    openRowActions();
    expect(
      screen.getByRole("menuitem", { name: "Print barcode label" }),
    ).toBeTruthy();
  });

  it("opens scanning results with permission-gated quick actions", async () => {
    permissionState.permissions = new Set([
      "inventory.stock.read",
      "inventory.stock.receive",
    ]);
    lookupState.mutate.mockImplementation(
      (
        _barcode: string,
        options?: { onSuccess?: (stock: typeof fixtures.summary) => void },
      ) => {
        options?.onSuccess?.(fixtures.summary);
      },
    );

    renderPage();

    fireEvent.change(screen.getByLabelText(/scan stock barcode/i), {
      target: { value: " 000001 " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Find stock" }));

    const dialog = await screen.findByRole("dialog", {
      name: "Flour",
    });

    expect(lookupState.mutate).toHaveBeenCalledWith(
      "000001",
      expect.any(Object),
    );
    expect(within(dialog).getAllByText("000001").length).toBeGreaterThan(0);
    expect(
      within(dialog).getByRole("button", { name: "Receive" }),
    ).toBeTruthy();
    expect(
      within(dialog).getByRole("button", { name: "History" }),
    ).toBeTruthy();
    expect(
      within(dialog).getByRole("button", { name: "Print label" }),
    ).toBeTruthy();
    expect(
      within(dialog).queryByRole("button", { name: "Issue" }),
    ).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: "Adjust" }),
    ).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: "Transfer" }),
    ).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: "Stock card" }),
    ).toBeNull();
  });

  it("keeps mutation actions hidden for an inactive scanned item", async () => {
    permissionState.permissions = new Set([
      "inventory.stock.read",
      "inventory.stock.receive",
      "inventory.stock.issue",
      "inventory.stock.adjust",
      "inventory.stock-card.read",
    ]);
    const inactiveStock = {
      ...fixtures.summary,
      isActive: false,
      status: "OutOfStock",
    };
    lookupState.mutate.mockImplementation(
      (
        _barcode: string,
        options?: { onSuccess?: (stock: typeof inactiveStock) => void },
      ) => {
        options?.onSuccess?.(inactiveStock);
      },
    );

    renderPage();

    fireEvent.change(screen.getByLabelText(/scan stock barcode/i), {
      target: { value: "000001" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Find stock" }));

    const dialog = await screen.findByRole("dialog", {
      name: "Flour",
    });

    expect(within(dialog).getByText(/item is inactive/i)).toBeTruthy();
    expect(
      within(dialog).queryByRole("button", { name: "Receive" }),
    ).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: "Issue" }),
    ).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: "Adjust" }),
    ).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: "Transfer" }),
    ).toBeNull();
    expect(
      within(dialog).getByRole("button", { name: "History" }),
    ).toBeTruthy();
    expect(
      within(dialog).getByRole("button", { name: "Stock card" }),
    ).toBeTruthy();
    expect(
      within(dialog).getByRole("button", { name: "Print label" }),
    ).toBeTruthy();
  });

  it("opens the receive dialog from scanned stock details", async () => {
    permissionState.permissions = new Set([
      "inventory.stock.read",
      "inventory.stock.receive",
    ]);
    lookupState.mutate.mockImplementation(
      (
        _barcode: string,
        options?: { onSuccess?: (stock: typeof fixtures.summary) => void },
      ) => {
        options?.onSuccess?.(fixtures.summary);
      },
    );

    renderPage();

    fireEvent.change(screen.getByLabelText(/scan stock barcode/i), {
      target: { value: "000001" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Find stock" }));

    const detailsDialog = await screen.findByRole("dialog", {
      name: "Flour",
    });
    fireEvent.click(
      within(detailsDialog).getByRole("button", { name: "Receive" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Receive stock" }),
    ).toBeTruthy();
  });

  it("opens barcode labels from the table and from stock details", async () => {
    permissionState.permissions = new Set(["inventory.stock.read"]);

    renderPage();

    openRowActions();
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Print barcode label" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Barcode label" }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    fireEvent.click(screen.getByText("FLR-001"));
    const detailsDialog = await screen.findByRole("dialog", {
      name: "Flour",
    });
    fireEvent.click(
      within(detailsDialog).getByRole("button", { name: "Print label" }),
    );

    expect(
      await screen.findByRole("dialog", { name: "Barcode label" }),
    ).toBeTruthy();
  });

  it("filters stock by stock number", () => {
    permissionState.permissions = new Set(["inventory.stock.read"]);

    renderPage();

    fireEvent.change(screen.getByLabelText(/search stock/i), {
      target: { value: "000001" },
    });

    expect(screen.getByText("FLR-001")).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/search stock/i), {
      target: { value: "999999" },
    });

    expect(screen.queryByText("FLR-001")).toBeNull();
    expect(screen.getByText("No matching stock items")).toBeTruthy();
  });
});

describe("InventoryStockPage workspace", () => {
  it("opens the details side panel from a row and from the row menu", async () => {
    permissionState.permissions = new Set(["inventory.stock.read"]);

    renderPage();

    fireEvent.click(screen.getByText("FLR-001"));
    const rowDialog = await screen.findByRole("dialog", { name: "Flour" });
    expect(
      within(rowDialog).getByRole("button", { name: "Close" }),
    ).toBeTruthy();
    fireEvent.click(within(rowDialog).getByRole("button", { name: "Close" }));

    openRowActions();
    fireEvent.click(screen.getByRole("menuitem", { name: "View details" }));

    expect(await screen.findByRole("dialog", { name: "Flour" })).toBeTruthy();
  });

  it("filters rows with the status tabs", () => {
    permissionState.permissions = new Set(["inventory.stock.read"]);
    stockState.items = [
      makeSummary({}),
      makeSummary({
        inventoryItemId: "item-2",
        itemCode: "SGR-001",
        stockNumber: "000002",
        itemName: "Sugar",
        status: "LowStock",
      }),
    ];

    renderPage();

    expect(getBodyRows()).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: /^Low stock/ }));

    expect(getBodyRows()).toHaveLength(1);
    expect(screen.getByText("Sugar")).toBeTruthy();
    expect(screen.queryByText("Flour")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /^Out of stock/ }));
    expect(screen.getByText("No matching stock items")).toBeTruthy();
  });

  it("sorts rows from the column headers", () => {
    permissionState.permissions = new Set(["inventory.stock.read"]);
    stockState.items = [
      makeSummary({}),
      makeSummary({
        inventoryItemId: "item-2",
        itemCode: "SGR-001",
        stockNumber: "000002",
        itemName: "Sugar",
        quantityOnHand: 3,
        status: "LowStock",
      }),
    ];

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Sort by On hand" }));

    expect(getBodyRows()[0].textContent).toContain("Sugar");
    expect(getBodyRows()[1].textContent).toContain("Flour");

    fireEvent.click(screen.getByRole("button", { name: "Sort by On hand" }));

    expect(getBodyRows()[0].textContent).toContain("Flour");
    expect(getBodyRows()[1].textContent).toContain("Sugar");
  });

  it("paginates rows ten at a time", () => {
    permissionState.permissions = new Set(["inventory.stock.read"]);
    stockState.items = Array.from({ length: 11 }, (_, index) => {
      const number = String(index + 1).padStart(6, "0");

      return makeSummary({
        inventoryItemId: `item-${index + 1}`,
        itemCode: `ITM-${index + 1}`,
        stockNumber: number,
        itemName: `Item ${index + 1}`,
      });
    });

    renderPage();

    expect(screen.getByText("Page 1 of 2")).toBeTruthy();
    expect(getBodyRows()).toHaveLength(10);
    expect(screen.getByText("Item 1")).toBeTruthy();
    expect(screen.queryByText("Item 11")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    expect(screen.getByText("Page 2 of 2")).toBeTruthy();
    expect(getBodyRows()).toHaveLength(1);
    expect(screen.getByText("Item 11")).toBeTruthy();
    expect(screen.queryByText("Item 1")).toBeNull();
  });
});
