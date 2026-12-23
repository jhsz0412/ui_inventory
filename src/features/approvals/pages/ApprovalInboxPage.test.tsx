import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import ApprovalInboxPage from "@/features/approvals/pages/ApprovalInboxPage";
import type { PendingApproval } from "@/features/approvals/types/approval";

const permissionState = vi.hoisted(() => ({
  permissions: new Set<string>(),
}));

const inboxState = vi.hoisted<{
  items: PendingApproval[];
  totalCount: number;
}>(() => ({ items: [], totalCount: 0 }));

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

vi.mock("@/features/approvals/hooks/use-approvals", () => ({
  useApprovalInbox: () => ({
    data: {
      page: 1,
      pageSize: 20,
      totalCount: inboxState.totalCount,
      items: inboxState.items,
    },
    isPending: false,
    isError: false,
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
    isFetching: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

const requisitionItem: PendingApproval = {
  approvalType: 1,
  approvalId: "approval-req-1",
  stepId: "step-req-1",
  subjectId: "req-1",
  subjectNumber: "REQ-202612-0001",
  departmentId: "dept-1",
  departmentName: "Laboratory",
  requestedByEmployeeId: "employee-requester",
  requestedByEmployeeName: "Doe, Jane",
  requestedAtUtc: "2026-01-03T08:00:00Z",
  approvalStartedAtUtc: "2026-01-03T09:00:00Z",
  currentSequenceOrder: 1,
  totalSteps: 2,
  approvalStatus: "PendingApproval",
  subjectStatus: "Submitted",
  stepStatus: 1,
};

const ppmpItem: PendingApproval = {
  approvalType: 2,
  approvalId: "approval-ppmp-1",
  stepId: "step-ppmp-1",
  subjectId: "ppmp-1",
  subjectNumber: "PPMP-2026-001",
  departmentId: "dept-1",
  departmentName: "Laboratory",
  requestedByEmployeeId: "employee-requester",
  requestedByEmployeeName: "Doe, Jane",
  requestedAtUtc: "2026-01-04T08:00:00Z",
  approvalStartedAtUtc: "2026-01-04T09:00:00Z",
  currentSequenceOrder: 1,
  totalSteps: 2,
  approvalStatus: "PendingApproval",
  subjectStatus: "Submitted",
  stepStatus: 1,
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={["/approvals/inbox"]}>
      <ApprovalInboxPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  permissionState.permissions = new Set([
    "approvals.inbox.read",
    "planning.ppmp.read",
  ]);
  inboxState.items = [requisitionItem, ppmpItem];
  inboxState.totalCount = 2;
});

describe("ApprovalInboxPage", () => {
  it("lists both requisition and PPMP approvals", () => {
    renderPage();

    expect(screen.getByText("REQ-202612-0001")).toBeTruthy();
    expect(screen.getByText("PPMP-2026-001")).toBeTruthy();
    expect(screen.getByText("Requisition")).toBeTruthy();
    expect(screen.getByText("PPMP")).toBeTruthy();
    expect(screen.getByText("2 pending approvals")).toBeTruthy();

    const requisitionCard = screen
      .getByText("Requisitions")
      .closest("article") as HTMLElement;
    const ppmpCard = screen
      .getByText("PPMPs")
      .closest("article") as HTMLElement;

    expect(within(requisitionCard).getByText("1")).toBeTruthy();
    expect(within(ppmpCard).getByText("1")).toBeTruthy();
  });

  it("routes each approval to the correct details page", () => {
    renderPage();

    expect(
      screen
        .getByRole("link", { name: /view requisition/i })
        .getAttribute("href"),
    ).toBe("/approvals/inbox/req-1");

    expect(
      screen
        .getByRole("link", { name: /view ppmp/i })
        .getAttribute("href"),
    ).toBe("/planning/ppmps/ppmp-1");
  });

  it("labels a submitted document as approval in progress", () => {
    renderPage();

    const requisitionRow = screen
      .getByText("REQ-202612-0001")
      .closest("tr") as HTMLElement;
    const ppmpRow = screen
      .getByText("PPMP-2026-001")
      .closest("tr") as HTMLElement;

    expect(within(requisitionRow).getByText("Approval in progress")).toBeTruthy();
    expect(within(ppmpRow).getByText("Approval in progress")).toBeTruthy();
  });

  it("does not link a PPMP when the employee cannot read PPMPs", () => {
    permissionState.permissions = new Set(["approvals.inbox.read"]);

    renderPage();

    expect(
      screen.queryByRole("link", { name: /view ppmp/i }),
    ).toBeNull();
    expect(
      screen.getByRole("link", { name: /view requisition/i }),
    ).toBeTruthy();
  });

  it("renders an empty state when nothing is waiting", () => {
    inboxState.items = [];
    inboxState.totalCount = 0;

    renderPage();

    expect(screen.getByText("No pending approvals")).toBeTruthy();
  });
});
