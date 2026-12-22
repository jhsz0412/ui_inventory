import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import InventoryItemsPage from "@/features/inventory/pages/InventoryItemsPage";

const permissionState = vi.hoisted(() => ({
  permissions: new Set<string>(),
}));

const fixtures = vi.hoisted(() => ({
  item: {
    id: "item-1",
    itemCode: "FLR-001",
    stockNumber: "000123",
    name: "Flour",
    description: null,
    categoryId: "category-1",
    unitOfMeasureId: "unit-1",
    reorderLevel: 10,
    isActive: true,
  },
  category: {
    id: "category-1",
    code: "DRY",
    name: "Dry goods",
    description: null,
    isActive: true,
  },
  unit: {
    id: "unit-1",
    code: "KG",
    name: "Kilogram",
    isActive: true,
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
  "@/features/inventory/hooks/use-inventory-items",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@/features/inventory/hooks/use-inventory-items")
      >();

    return {
      ...actual,
      useInventoryItems: () => ({
        data: [fixtures.item],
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

vi.mock(
  "@/features/inventory/hooks/use-inventory-categories",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@/features/inventory/hooks/use-inventory-categories")
      >();

    return {
      ...actual,
      useInventoryCategories: () => ({
        data: [fixtures.category],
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

vi.mock(
  "@/features/inventory/hooks/use-units-of-measure",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@/features/inventory/hooks/use-units-of-measure")
      >();

    return {
      ...actual,
      useUnitsOfMeasure: () => ({
        data: [fixtures.unit],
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

function renderPage() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <InventoryItemsPage />
    </QueryClientProvider>,
  );
}

describe("InventoryItemsPage permissions and stock number", () => {
  it("shows the backend-generated stock number", () => {
    permissionState.permissions = new Set(["inventory.items.read"]);

    renderPage();

    expect(screen.getByText("Stock no. 000123")).toBeTruthy();
    expect(screen.getByText("FLR-001")).toBeTruthy();
  });

  it("keeps read-only access while hiding create and lifecycle actions", () => {
    permissionState.permissions = new Set(["inventory.items.read"]);

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Actions" }));
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent))
      .toEqual(["Export", "Refresh"]);
    expect(
      screen.queryByRole("button", { name: /edit flour/i }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: /deactivate flour/i }),
    ).toBeNull();
    expect(
      screen.getByRole("button", { name: /view details for flour/i }),
    ).toBeTruthy();
  });

  it("shows the create and update actions when granted", () => {
    permissionState.permissions = new Set([
      "inventory.items.read",
      "inventory.items.create",
      "inventory.items.update",
      "inventory.items.delete",
    ]);

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Actions" }));
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent))
      .toEqual(["Add", "Import", "Export", "Refresh"]);
    expect(
      screen.getByRole("button", { name: /edit flour/i }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /deactivate flour/i }),
    ).toBeTruthy();
  });

  it("shows a locked state when items read is missing", () => {
    renderPage();

    expect(
      screen.getByText(
        "You do not have permission to view inventory items",
      ),
    ).toBeTruthy();
  });
});
