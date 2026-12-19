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

vi.mock("@/features/approvals/hooks/use-approvals", () => ({
  useRequisitionApprovalAudit: () => ({
    data: [],
    isPending: false,
    isError: false,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

// Keep the legacy panel detectable if it is added back to the requisition page.
vi.mock(
  "@/features/requisitions/components/RequisitionIssuancesPanel",
  () => ({ default: () => <div>Issuances panel</div> }),
);

vi.mock(
  "@/features/requisitions/components/RequisitionApprovalProgress",
  () => ({ default: () => <div>Approval progress panel</div> }),
);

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
  it("links approved requisitions to tracking without showing the warehouse panel", () => {
    permissionState.permissions = new Set(["requisitions.read", "fulfillment.read", "requisitions.issue"]);
    requisitionState.requisition = { ...requisitionState.requisition, status: "Approved" };

    renderPage();

    expect(screen.getByRole("link", { name: "Track requisition" }).getAttribute("href"))
      .toBe(`/requisitions/tracking/${requisitionState.requisition.id}`);
    expect(screen.queryByText("Issuances panel")).toBeNull();
    expect(screen.queryByRole("link", { name: "Fulfillment progress" })).toBeNull();
  });

  it("renders department, fiscal year, and item data returned by the backend", () => {
    permissionState.permissions = new Set(["requisitions.read"]);

    renderPage();

    expect(screen.getByText("Laboratory")).toBeTruthy();
    expect(screen.getByText("FY-2026 — Fiscal Year 2026")).toBeTruthy();
    expect(screen.getByText("000123")).toBeTruthy();
    expect(screen.getByText("Flour")).toBeTruthy();
    expect(screen.getByText("kg")).toBeTruthy();
    expect(screen.getByText(/Ada Requester/)).toBeTruthy();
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

  it("offers item edit and remove actions only for a draft with update", () => {
    permissionState.permissions = new Set([
      "requisitions.read",
      "requisitions.update",
    ]);

    renderPage();

    expect(
      screen.getByRole("button", { name: "Edit Flour" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Remove Flour" }),
    ).toBeTruthy();
  });

  it("hides item edit and remove actions from a read-only user", () => {
    permissionState.permissions = new Set(["requisitions.read"]);

    renderPage();

    expect(screen.queryByRole("button", { name: "Edit Flour" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Remove Flour" })).toBeNull();
  });

  it("offers submission for a draft with requisitions.submit", () => {
    permissionState.permissions = new Set([
      "requisitions.read",
      "requisitions.submit",
    ]);

    renderPage();

    expect(
      screen.getByRole("button", { name: /submit for approval/i }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /cancel requisition/i }),
    ).toBeNull();
  });

  it("hides submission without requisitions.submit", () => {
    permissionState.permissions = new Set(["requisitions.read"]);

    renderPage();

    expect(
      screen.queryByRole("button", { name: /submit for approval/i }),
    ).toBeNull();
  });

  it("offers cancellation only for draft or submitted requisitions", () => {
    permissionState.permissions = new Set([
      "requisitions.read",
      "requisitions.cancel",
    ]);

    renderPage();

    expect(
      screen.getByRole("button", { name: /cancel requisition/i }),
    ).toBeTruthy();
  });

  it("hides cancellation for an approved requisition", () => {
    permissionState.permissions = new Set([
      "requisitions.read",
      "requisitions.cancel",
    ]);
    requisitionState.requisition = {
      ...requisitionState.requisition,
      status: "Approved",
    };

    renderPage();

    expect(
      screen.queryByRole("button", { name: /cancel requisition/i }),
    ).toBeNull();
  });

  it("does not treat read-only requisition access as a write permission", () => {
    permissionState.permissions = new Set(["requisitions.read"]);

    renderPage();

    expect(screen.queryByRole("button", { name: /add ppmp item/i })).toBeNull();
    expect(
      screen.queryByRole("button", { name: /submit for approval/i }),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: /cancel requisition/i }),
    ).toBeNull();
  });
});
