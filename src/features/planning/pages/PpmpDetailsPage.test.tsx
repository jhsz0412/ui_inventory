import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import PpmpDetailsPage from "@/features/planning/pages/PpmpDetailsPage";
import type { Ppmp, PpmpStatus } from "@/features/planning/types/ppmp";

const permissionState = vi.hoisted(() => ({
  permissions: new Set<string>(),
}));

const ppmpState = vi.hoisted<{ ppmp: Ppmp }>(() => ({
  ppmp: {
    id: "ppmp-1",
    fiscalYearId: "fy-1",
    departmentId: "dept-1",
    code: "PPMP-LAB-2026",
    description: "Laboratory procurement plan",
    status: "Draft",
    totalEstimatedBudget: 250,
    submittedAtUtc: null,
    approvedAtUtc: null,
    createdAtUtc: "2026-01-02T08:00:00Z",
    updatedAtUtc: "2026-01-02T08:00:00Z",
    items: [
      {
        id: "ppmp-item-1",
        ppmpId: "ppmp-1",
        inventoryItemId: "item-1",
        itemCode: "FLR-001",
        itemName: "Flour",
        unitOfMeasureCode: "kg",
        plannedQuantity: 10,
        estimatedUnitCost: 25,
        estimatedTotalCost: 250,
        approvedQuantity: null,
        approvedUnitCost: null,
        approvedTotalCost: null,
        createdAtUtc: "2026-01-02T08:00:00Z",
        updatedAtUtc: "2026-01-02T08:00:00Z",
      },
    ],
    approvalHistory: [
      {
        id: "history-1",
        action: "Created",
        actorEmployeeId: "employee-1",
        actorEmployeeName: "Doe, Jane",
        previousStatus: null,
        newStatus: "Draft",
        comments: null,
        occurredAtUtc: "2026-01-02T08:00:00Z",
      },
    ],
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

vi.mock("@/features/planning/hooks/use-ppmps", () => ({
  usePpmp: () => ({
    data: ppmpState.ppmp,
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
    <MemoryRouter initialEntries={["/planning/ppmps/ppmp-1"]}>
      <Routes>
        <Route path="/planning/ppmps/:ppmpId" element={<PpmpDetailsPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

function setStatus(status: PpmpStatus) {
  ppmpState.ppmp = { ...ppmpState.ppmp, status };
}

beforeEach(() => {
  permissionState.permissions = new Set(["planning.ppmp.read"]);
  setStatus("Draft");
});

describe("PpmpDetailsPage workflow permissions", () => {
  it("keeps a draft read-only without update or submit permissions", () => {
    renderPage();

    expect(screen.getByText("PPMP-LAB-2026")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /edit ppmp/i }),
    ).toBeNull();
    expect(screen.queryAllByRole("button", { name: /add item/i })).toHaveLength(
      0,
    );
    expect(screen.queryByRole("button", { name: /submit/i })).toBeNull();
  });

  it("shows edit, item entry, and submit for an editable draft", () => {
    permissionState.permissions = new Set([
      "planning.ppmp.read",
      "planning.ppmp.update",
      "planning.ppmp.submit",
    ]);

    renderPage();

    expect(
      screen.getByRole("button", { name: /edit ppmp/i }),
    ).toBeTruthy();
    expect(
      screen.getAllByRole("button", { name: /add item/i }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /^submit$/i })).toBeTruthy();
  });

  it("shows only approval actions for a submitted PPMP", () => {
    setStatus("Submitted");
    permissionState.permissions = new Set([
      "planning.ppmp.read",
      "planning.ppmp.approve",
      "planning.ppmp.return",
      "planning.ppmp.reject",
    ]);

    renderPage();

    expect(screen.getByRole("button", { name: /^approve$/i })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /return for revision/i }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: /^reject$/i })).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /edit ppmp/i }),
    ).toBeNull();
  });

  it("does not show approval actions without their permissions", () => {
    setStatus("Submitted");
    permissionState.permissions = new Set([
      "planning.ppmp.read",
      "planning.ppmp.update",
    ]);

    renderPage();

    expect(screen.queryByRole("button", { name: /^approve$/i })).toBeNull();
    expect(
      screen.queryByRole("button", { name: /return for revision/i }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: /^reject$/i })).toBeNull();
  });

  it("renders the embedded approval history", () => {
    renderPage();

    expect(screen.getAllByText("Created").length).toBeGreaterThan(0);
    expect(screen.getByText("Doe, Jane")).toBeTruthy();
    expect(screen.queryByText("employee-1")).toBeNull();
  });
});
