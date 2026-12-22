import { beforeEach, describe, expect, it, vi } from "vitest";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import PpmpDetailsPage from "@/features/planning/pages/PpmpDetailsPage";
import type { Ppmp, PpmpStatus } from "@/features/planning/types/ppmp";
import type { PpmpApproval, PpmpApprovalStep } from "@/features/approvals/types/approval";

const permissionState = vi.hoisted(() => ({
  permissions: new Set<string>(),
}));

const userState = vi.hoisted(() => ({
  employeeId: "employee-approver",
}));

const approvalState = vi.hoisted<{ approval: PpmpApproval | null }>(() => ({
  approval: null,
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
    createdByEmployeeId: "employee-requester",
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

vi.mock("@/features/auth/hooks/use-auth", () => ({
  useAuth: () => ({
    user: {
      id: "user-1",
      employeeId: userState.employeeId,
      userName: "approver",
      email: "approver@example.com",
    },
    accessToken: "token",
    isAuthenticated: true,
    isInitializing: false,
    login: vi.fn(),
    logout: vi.fn(),
  }),
}));

vi.mock("@/features/approvals/hooks/use-approvals", () => ({
  ppmpApprovalsQueryKey: ["approvals", "ppmps"],
  usePpmpApproval: () => ({
    data: approvalState.approval,
    isPending: false,
    isError: false,
    isSuccess: approvalState.approval !== null,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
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
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/planning/ppmps/ppmp-1"]}>
        <Routes>
          <Route path="/planning/ppmps/:ppmpId" element={<PpmpDetailsPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function setStatus(status: PpmpStatus) {
  ppmpState.ppmp = { ...ppmpState.ppmp, status };
}

function createApproval(
  options: {
    currentApproverEmployeeId?: string | null;
    currentApproverEmployeeName?: string | null;
    firstStepStatus?: PpmpApprovalStep["status"];
    isCompleted?: boolean;
  } = {},
): PpmpApproval {
  const firstStepStatus = options.firstStepStatus ?? 1;
  const isCompleted = options.isCompleted ?? false;

  return {
    id: "approval-1",
    ppmpId: "ppmp-1",
    departmentId: "dept-1",
    isCompleted,
    isRejected: false,
    isCancelled: false,
    startedAtUtc: "2026-01-03T08:00:00Z",
    completedAtUtc: isCompleted ? "2026-01-04T08:00:00Z" : null,
    currentApproverEmployeeId:
      options.currentApproverEmployeeId === undefined
        ? userState.employeeId
        : options.currentApproverEmployeeId,
    currentApproverEmployeeName:
      options.currentApproverEmployeeName === undefined
        ? "Cruz, Maria"
        : options.currentApproverEmployeeName,
    steps: [
      {
        id: "step-1",
        approverEmployeeId: "employee-approver",
        approverEmployeeName: "Cruz, Maria",
        sequenceOrder: 1,
        status: firstStepStatus,
        actedAtUtc:
          firstStepStatus === 1 ? null : "2026-01-03T09:00:00Z",
        comments: null,
      },
      {
        id: "step-2",
        approverEmployeeId: "employee-director",
        approverEmployeeName: "Reyes, Ana",
        sequenceOrder: 2,
        status: isCompleted ? 2 : 1,
        actedAtUtc: isCompleted ? "2026-01-04T08:00:00Z" : null,
        comments: null,
      },
    ],
  };
}

beforeEach(() => {
  permissionState.permissions = new Set(["planning.ppmp.read"]);
  userState.employeeId = "employee-approver";
  approvalState.approval = null;
  ppmpState.ppmp = {
    ...ppmpState.ppmp,
    createdByEmployeeId: "employee-requester",
  };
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
    approvalState.approval = createApproval();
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
    approvalState.approval = createApproval();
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

  it("hides approve and reject once the employee's step is already approved", () => {
    setStatus("Submitted");
    approvalState.approval = createApproval({
      currentApproverEmployeeId: "employee-director",
      currentApproverEmployeeName: "Reyes, Ana",
      firstStepStatus: 2,
    });
    permissionState.permissions = new Set([
      "planning.ppmp.read",
      "planning.ppmp.approve",
      "planning.ppmp.return",
      "planning.ppmp.reject",
    ]);

    renderPage();

    expect(screen.queryByRole("button", { name: /^approve$/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /^reject$/i })).toBeNull();
    expect(
      screen.getByRole("button", { name: /return for revision/i }),
    ).toBeTruthy();
    expect(screen.getByText("Reyes, Ana")).toBeTruthy();
  });

  it("hides approve and reject when another employee is the current approver", () => {
    setStatus("Submitted");
    approvalState.approval = createApproval({
      currentApproverEmployeeId: "employee-director",
      currentApproverEmployeeName: "Reyes, Ana",
    });
    permissionState.permissions = new Set([
      "planning.ppmp.read",
      "planning.ppmp.approve",
      "planning.ppmp.reject",
    ]);

    renderPage();

    expect(screen.queryByRole("button", { name: /^approve$/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /^reject$/i })).toBeNull();
  });

  it("does not let the requester approve or reject their own PPMP", () => {
    setStatus("Submitted");
    ppmpState.ppmp = {
      ...ppmpState.ppmp,
      createdByEmployeeId: userState.employeeId,
    };
    approvalState.approval = createApproval();
    permissionState.permissions = new Set([
      "planning.ppmp.read",
      "planning.ppmp.approve",
      "planning.ppmp.reject",
    ]);

    renderPage();

    expect(screen.queryByRole("button", { name: /^approve$/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /^reject$/i })).toBeNull();
  });

  it("hides approval decisions when the approval chain is already closed", () => {
    setStatus("Submitted");
    approvalState.approval = createApproval({
      currentApproverEmployeeId: null,
      currentApproverEmployeeName: null,
      isCompleted: true,
    });
    permissionState.permissions = new Set([
      "planning.ppmp.read",
      "planning.ppmp.approve",
      "planning.ppmp.reject",
    ]);

    renderPage();

    expect(screen.queryByRole("button", { name: /^approve$/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /^reject$/i })).toBeNull();
  });

  it("renders the embedded approval history", () => {
    renderPage();

    expect(screen.getAllByText("Created").length).toBeGreaterThan(0);
    expect(screen.getByText("Doe, Jane")).toBeTruthy();
    expect(screen.queryByText("employee-1")).toBeNull();
  });
});
