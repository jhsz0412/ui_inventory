import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import InventoryStockPage from "@/features/inventory/pages/InventoryStockPage";

const permissionState = vi.hoisted(() => ({
  permissions: new Set<string>(),
}));

const fixtures = vi.hoisted(() => ({
  summary: {
    inventoryItemId: "item-1",
    itemCode: "FLR-001",
    itemName: "Flour",
    quantityOnHand: 20,
    reorderLevel: 5,
    isActive: true,
    lastUpdatedUtc: "2026-01-01T00:00:00Z",
    status: "InStock",
  },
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
        data: [fixtures.summary],
        isPending: false,
        isError: false,
        isSuccess: true,
        isFetching: false,
        error: null,
        refetch: vi.fn(),
      }),
    };
  },
);

beforeEach(() => {
  permissionState.permissions = new Set<string>();
});

describe("InventoryStockPage permissions", () => {
  it("shows a locked state when stock read is missing", () => {
    render(<InventoryStockPage />);

    expect(
      screen.getByText(
        "You do not have permission to view inventory stock",
      ),
    ).toBeTruthy();
  });

  it("keeps read-only access while hiding mutation and stock card actions", () => {
    permissionState.permissions = new Set(["inventory.stock.read"]);

    render(<InventoryStockPage />);

    expect(screen.getByText("FLR-001")).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: /view stock details for flour/i,
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: /view stock history for flour/i,
      }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", {
        name: /receive stock for flour/i,
      }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", {
        name: /issue stock for flour/i,
      }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", {
        name: /adjust stock for flour/i,
      }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", {
        name: /transfer stock for flour/i,
      }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", {
        name: /view stock card for flour/i,
      }),
    ).toBeNull();
  });

  it("shows receive, issue, and adjust when the matching permissions are granted", () => {
    permissionState.permissions = new Set([
      "inventory.stock.read",
      "inventory.stock.receive",
      "inventory.stock.issue",
      "inventory.stock.adjust",
    ]);

    render(<InventoryStockPage />);

    expect(
      screen.getByRole("button", {
        name: /receive stock for flour/i,
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: /issue stock for flour/i,
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: /adjust stock for flour/i,
      }),
    ).toBeTruthy();
  });

  it("requires both issue and receive to show the transfer action", () => {
    permissionState.permissions = new Set([
      "inventory.stock.read",
      "inventory.stock.issue",
    ]);

    const { unmount } = render(<InventoryStockPage />);

    expect(
      screen.queryByRole("button", {
        name: /transfer stock for flour/i,
      }),
    ).toBeNull();

    unmount();

    permissionState.permissions = new Set([
      "inventory.stock.read",
      "inventory.stock.issue",
      "inventory.stock.receive",
    ]);

    render(<InventoryStockPage />);

    expect(
      screen.getByRole("button", {
        name: /transfer stock for flour/i,
      }),
    ).toBeTruthy();
  });

  it("shows the New stock action only with the receive permission", () => {
    permissionState.permissions = new Set(["inventory.stock.read"]);

    const { unmount } = render(<InventoryStockPage />);

    expect(
      screen.queryByRole("button", { name: "New stock" }),
    ).toBeNull();

    unmount();

    permissionState.permissions = new Set([
      "inventory.stock.read",
      "inventory.stock.receive",
    ]);

    render(<InventoryStockPage />);

    expect(
      screen.getByRole("button", { name: "New stock" }),
    ).toBeTruthy();
  });

  it("shows the stock card action only with the stock card permission", () => {
    permissionState.permissions = new Set(["inventory.stock.read"]);

    const { unmount } = render(<InventoryStockPage />);

    expect(
      screen.queryByRole("button", {
        name: /view stock card for flour/i,
      }),
    ).toBeNull();

    unmount();

    permissionState.permissions = new Set([
      "inventory.stock.read",
      "inventory.stock-card.read",
    ]);

    render(<InventoryStockPage />);

    expect(
      screen.getByRole("button", {
        name: /view stock card for flour/i,
      }),
    ).toBeTruthy();
  });
});
