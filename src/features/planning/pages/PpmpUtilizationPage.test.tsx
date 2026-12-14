import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import PpmpUtilizationPage from "@/features/planning/pages/PpmpUtilizationPage";

const permissionState = vi.hoisted(() => ({
  permissions: new Set<string>(),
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

vi.mock("@/features/planning/hooks/use-ppmps", () => ({
  usePpmp: () => ({
    data: {
      id: "ppmp-1",
      code: "PPMP-LAB-2026",
      status: "Approved",
    },
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
  }),
  usePpmpUtilization: () => ({
    data: {
      ppmpId: "ppmp-1",
      fiscalYearId: "fy-1",
      departmentId: "dept-1",
      code: "PPMP-LAB-2026",
      status: "Approved",
      approvedBudget: 1000,
      reservedBudget: 200,
      fulfilledBudget: 300,
      remainingBudget: 500,
      items: [
        {
          ppmpItemId: "ppmp-item-1",
          inventoryItemId: "item-1",
          itemCode: "FLR-001",
          itemName: "Flour",
          unitOfMeasureCode: "kg",
          approvedQuantity: 100,
          reservedQuantity: 20,
          fulfilledQuantity: 30,
          remainingQuantity: 50,
          estimatedUnitCost: 10,
          approvedBudget: 1000,
          reservedBudget: 200,
          fulfilledBudget: 300,
          remainingBudget: 500,
        },
      ],
    },
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/features/planning/hooks/use-fiscal-years", () => ({
  useFiscalYears: () => ({
    data: [
      {
        id: "fy-1",
        code: "FY-2026",
        name: "Fiscal Year 2026",
        startDate: "2026-01-01",
        endDate: "2026-12-31",
        status: "Open",
        isActive: true,
        createdAtUtc: "2026-01-01T00:00:00Z",
        updatedAtUtc: "2026-01-01T00:00:00Z",
      },
    ],
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/features/organization/departments/hooks/use-departments", () => ({
  useDepartments: () => ({
    data: [
      {
        id: "dept-1",
        code: "LAB",
        name: "Laboratory",
        isActive: true,
        createdAtUtc: "2026-01-01T00:00:00Z",
      },
    ],
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/planning/ppmps/ppmp-1/utilization"]}>
      <Routes>
        <Route
          path="/planning/ppmps/:ppmpId/utilization"
          element={<PpmpUtilizationPage />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  permissionState.permissions = new Set([
    "planning.ppmp.utilization.read",
  ]);
});

describe("PpmpUtilizationPage", () => {
  it("reports reserved, fulfilled, and remaining allocations separately", () => {
    renderPage();

    expect(screen.getAllByText("Approved budget").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Reserved budget").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Fulfilled budget").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Remaining budget").length).toBeGreaterThan(0);
    expect(screen.getByText("Reserved qty")).toBeTruthy();
    expect(screen.getByText("Fulfilled qty")).toBeTruthy();
    expect(screen.getByText("Remaining qty")).toBeTruthy();
  });

  it("does not invent a requested allocation because the backend has none", () => {
    renderPage();

    expect(screen.queryByText(/requested/i)).toBeNull();
  });

  it("shows the locked state without the utilization permission", () => {
    permissionState.permissions = new Set(["planning.ppmp.read"]);

    renderPage();

    expect(screen.getByText("Utilization access required")).toBeTruthy();
  });
});
