import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import AppRouter from "@/app/router/AppRouter";
import { AuthContext } from "@/features/auth/hooks/auth-context";
import type { AuthContextValue } from "@/features/auth/hooks/auth-context";

vi.mock("@/components/layout/AppLayout", async () => {
  const { Outlet } = await import("react-router-dom");

  return { default: () => <Outlet /> };
});

vi.mock("@/features/inventory/pages/InventoryItemsPage", () => ({
  default: () => <h1>Inventory items page</h1>,
}));

vi.mock("@/features/inventory/pages/InventoryCategoriesPage", () => ({
  default: () => <h1>Inventory categories page</h1>,
}));

vi.mock("@/features/inventory/pages/UnitsOfMeasurePage", () => ({
  default: () => <h1>Units of measure page</h1>,
}));

vi.mock("@/features/inventory/pages/WarehousesPage", () => ({
  default: () => <h1>Warehouses page</h1>,
}));

vi.mock("@/features/inventory/pages/StorageLocationsPage", () => ({
  default: () => <h1>Storage locations page</h1>,
}));

vi.mock("@/features/inventory/pages/InventoryStockPage", () => ({
  default: () => <h1>Inventory stock page</h1>,
}));

vi.mock("@/components/shared/PlaceholderPage", () => ({
  default: () => <h1>Placeholder page</h1>,
}));

function encodeBase64Url(value: string): string {
  return btoa(value)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function makeToken(permissions: string[]): string {
  return `header.${encodeBase64Url(
    JSON.stringify({ permission: permissions }),
  )}.signature`;
}

function renderAt(path: string, permissions: string[]) {
  window.history.pushState({}, "", path);

  const value: AuthContextValue = {
    user: {
      id: "user-1",
      employeeId: "employee-1",
      userName: "admin",
      email: "admin@example.com",
    },
    accessToken: makeToken(permissions),
    isAuthenticated: true,
    isInitializing: false,
    login: vi.fn(),
    logout: vi.fn(),
  };

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    );
  }

  return render(
    <Wrapper>
      <AppRouter />
    </Wrapper>,
  );
}

beforeEach(() => {
  window.history.pushState({}, "", "/");
});

describe("inventory route protection", () => {
  it.each([
    "/inventory/items",
    "/inventory/categories",
    "/inventory/units-of-measure",
    "/inventory/warehouses",
    "/inventory/storage-locations",
    "/inventory/stock",
    "/inventory/stock-movements",
  ])("shows Forbidden for %s without the read permission", (path) => {
    renderAt(path, ["employees.read"]);

    expect(
      screen.getByText("You do not have permission to view this page"),
    ).toBeTruthy();
  });

  it("renders the items page with inventory.items.read", () => {
    renderAt("/inventory/items", ["inventory.items.read"]);

    expect(
      screen.getByRole("heading", { name: "Inventory items page" }),
    ).toBeTruthy();
  });

  it("does not let another inventory permission open the items page", () => {
    renderAt("/inventory/items", ["inventory.stock.read"]);

    expect(
      screen.getByText("You do not have permission to view this page"),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "Inventory items page" }),
    ).toBeNull();
  });

  it("renders the stock page and the stock movements placeholder with stock read", () => {
    renderAt("/inventory/stock", ["inventory.stock.read"]);

    expect(
      screen.getByRole("heading", { name: "Inventory stock page" }),
    ).toBeTruthy();
  });

  it("guards the stock movements route with stock read", () => {
    renderAt("/inventory/stock-movements", ["inventory.stock.read"]);

    expect(
      screen.getByRole("heading", { name: "Placeholder page" }),
    ).toBeTruthy();
  });
});
