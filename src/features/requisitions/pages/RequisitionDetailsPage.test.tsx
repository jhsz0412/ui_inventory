import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import RequisitionDetailsPage from "@/features/requisitions/pages/RequisitionDetailsPage";
import type { Requisition } from "@/features/requisitions/types/requisition";

const permissionState = vi.hoisted(() => ({
  permissions: new Set<string>(),
}));

const requisitionState = vi.hoisted<{ requisition: Requisition }>(() => ({
  requisition: {
    id: "req-1",
    requisitionNumber: "RIS-2026-0001",
    requestedByEmployeeId: "employee-1",
    departmentId: "dept-1",
    fiscalYearId: "fy-1",
    requestedAtUtc: "2026-01-02T08:00:00Z",
    purpose: "Laboratory supplies",
    status: "Draft",
    items: [
      {
        id: "req-item-1",
        ppmpItemId: "ppmp-item-1",
        inventoryItemId: "item-1",
        quantityRequested: 4,
        fulfilledQuantity: 0,
        estimatedUnitCost: 25,
        notes: null,
        stockNumber: "000123",
        itemName: "Flour",
        unitOfMeasure: "Kilogram",
        unitOfMeasureCode: "kg",
        remainingQuantity: 4,
      },
    ],
    receivedByEmployeeId: null,
    requestedBy: {
      employeeId: "employee-1",
      employeeNumber: "EMP-001",
      fullName: "Ada Requester",
    },
    receivedBy: null,
    department: {
      departmentId: "dept-1",
      code: "LAB",
      name: "Laboratory",
    },
    fiscalYear: {
      fiscalYearId: "fy-1",
      code: "FY-2026",
      name: "Fiscal Year 2026",
      status: "Open",
    },
    responsibilityCenterCode: null,
    approval: null,
    issuedBy: null,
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

vi.mock("@/features/requisitions/hooks/use-requisitions", () => ({
  useRequisition: () => ({
    data: requisitionState.requisition,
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
    <MemoryRouter initialEntries={["/requisitions/req-1"]}>
      <Routes>
        <Route
          path="/requisitions/:requisitionId"
          element={<RequisitionDetailsPage />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  permissionState.permissions = new Set<string>();
  requisitionState.requisition = {
    ...requisitionState.requisition,
    status: "Draft",
  };
});

describe("RequisitionDetailsPage PPMP integration", () => {
  it("renders department, fiscal year, and item data returned by the backend", () => {
    permissionState.permissions = new Set(["requisitions.read"]);

    renderPage();

    expect(screen.getByText("Laboratory")).toBeTruthy();
    expect(screen.getByText("FY-2026 — Fiscal Year 2026")).toBeTruthy();
    expect(screen.getByText("000123")).toBeTruthy();
    expect(screen.getByText("Flour")).toBeTruthy();
    expect(screen.getByText("kg")).toBeTruthy();
  });

  it("hides item entry without requisitions.update", () => {
    permissionState.permissions = new Set(["requisitions.read"]);

    renderPage();

    expect(
      screen.queryByRole("button", { name: /add ppmp item/i }),
    ).toBeNull();
  });

  it("shows item entry for a draft when requisitions.update is granted", () => {
    permissionState.permissions = new Set([
      "requisitions.read",
      "requisitions.update",
    ]);

    renderPage();

    expect(
      screen.getByRole("button", { name: /add ppmp item/i }),
    ).toBeTruthy();
  });

  it("hides item entry once the requisition leaves draft", () => {
    permissionState.permissions = new Set([
      "requisitions.read",
      "requisitions.update",
    ]);
    requisitionState.requisition = {
      ...requisitionState.requisition,
      status: "Submitted",
    };

    renderPage();

    expect(
      screen.queryByRole("button", { name: /add ppmp item/i }),
    ).toBeNull();
  });
});
