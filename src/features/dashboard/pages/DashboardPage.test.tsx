import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import DashboardPage from "@/features/dashboard/pages/DashboardPage";
import { AuthContext } from "@/features/auth/hooks/auth-context";
import type { AuthContextValue } from "@/features/auth/hooks/auth-context";

const summaryState = vi.hoisted(() => ({
  data: undefined as unknown,
  isPending: false,
  isFetching: false,
  isError: false,
  error: null as unknown,
  refetch: vi.fn(),
  dataUpdatedAt: Date.now(),
}));

vi.mock("@/features/analytics/hooks/use-analytics", () => ({
  useAnalyticsSummary: () => summaryState,
  useInventoryAnalytics: () => ({
    data: undefined,
    isPending: true,
    isFetching: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
  useRequisitionAnalytics: () => ({
    data: undefined,
    isPending: true,
    isFetching: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
  useFulfillmentAnalytics: () => ({
    data: undefined,
    isPending: true,
    isFetching: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
  useDeliveryAnalytics: () => ({
    data: undefined,
    isPending: true,
    isFetching: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
  usePpmpAnalytics: () => ({
    data: undefined,
    isPending: true,
    isFetching: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/features/organization/departments/hooks/use-departments", () => ({
  useDepartments: () => ({ data: [], isPending: false, isError: false }),
}));

vi.mock("@/features/planning/hooks/use-fiscal-years", () => ({
  useFiscalYears: () => ({ data: [], isPending: false, isError: false }),
}));

vi.mock("@/features/inventory/hooks/use-inventory-categories", () => ({
  useInventoryCategories: () => ({ data: [], isPending: false, isError: false }),
}));

vi.mock("@/features/inventory/hooks/use-warehouses", () => ({
  useWarehouses: () => ({ data: [], isPending: false, isError: false }),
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

function renderDashboard() {
  const value: AuthContextValue = {
    user: {
      id: "user-1",
      employeeId: "employee-1",
      userName: "tester",
      email: "tester@example.com",
    },
    accessToken: makeToken([]),
    isAuthenticated: true,
    isInitializing: false,
    login: vi.fn(),
    logout: vi.fn(),
  };

  return render(
    <MemoryRouter>
      <AuthContext.Provider value={value}>
        <DashboardPage />
      </AuthContext.Provider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  summaryState.data = undefined;
  summaryState.isPending = false;
  summaryState.isFetching = false;
  summaryState.isError = false;
  summaryState.error = null;
  summaryState.refetch.mockReset();
  summaryState.dataUpdatedAt = Date.now();
});

describe("analytics dashboard", () => {
  it("renders a loading state", () => {
    summaryState.isPending = true;
    renderDashboard();
    expect(screen.getByText("Loading analytics...")).toBeTruthy();
  });

  it("renders an error state", () => {
    summaryState.isError = true;
    summaryState.error = new Error("network failure");
    renderDashboard();
    expect(screen.getByText("Unable to load analytics")).toBeTruthy();
  });

  it("renders the analytics header", () => {
    summaryState.data = {
      accessScope: "Global",
      fromUtc: "2026-01-01T00:00:00Z",
      toUtc: "2026-12-31T23:59:59Z",
      stockIssuedQuantity: 10,
      stockReceivedQuantity: 20,
      requisitionsSubmitted: 3,
      lowStockItems: 2,
      fulfillmentCompletionRate: 50,
      completedFulfillments: 1,
      acceptedFulfillments: 2,
      insights: [{ kind: "low-stock", message: "2 items low" }],
    };
    renderDashboard();
    expect(screen.getByText("Inventory Analytics")).toBeTruthy();
    expect(screen.getByText("Key observations")).toBeTruthy();
  });
});
