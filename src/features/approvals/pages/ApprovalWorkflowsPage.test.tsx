import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import ApprovalWorkflowsPage from "./ApprovalWorkflowsPage";

const api = vi.hoisted(() => ({
  getApprovalWorkflowDepartments: vi.fn(),
  getApprovalWorkflowApprovers: vi.fn(),
  getApprovalWorkflowsByDepartment: vi.fn(),
  createApprovalWorkflow: vi.fn(),
}));
vi.mock("@/features/approvals/api/approval-api", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("@/features/approvals/api/approval-api")
  >()),
  ...api,
}));
vi.mock("@/features/auth/hooks/use-auth", () => ({
  useAuth: () => ({ user: { id: "workflow-manager" } }),
}));
vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({
    hasPermission: (permission: string) =>
      permission.startsWith("approvals.workflows."),
  }),
}));

const finance = {
  id: "finance",
  name: "Finance",
  code: "FIN",
  isActive: true,
  canManage: true,
};
const engineering = {
  id: "engineering",
  name: "Engineering",
  code: "ENG",
  isActive: true,
  canManage: true,
};

const financeWorkflow = {
  id: "workflow-finance",
  departmentId: finance.id,
  approvalType: 1,
  name: "Finance approval",
  isActive: true,
  createdAtUtc: "2026-01-01T00:00:00Z",
  updatedAtUtc: "2026-01-01T00:00:00Z",
  steps: [
    {
      id: "step-1",
      approverEmployeeId: "employee-1",
      approverEmployeeName: "Ana Cruz",
      sequenceOrder: 1,
    },
  ],
};

function renderPage() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ApprovalWorkflowsPage />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  api.getApprovalWorkflowsByDepartment.mockResolvedValue([]);
});

it("creates a workflow for another department using the approval-specific selectors", async () => {
  api.getApprovalWorkflowDepartments.mockResolvedValue([engineering, finance]);
  api.getApprovalWorkflowApprovers.mockResolvedValue([
    { id: "approver-1", name: "Ana Cruz", employeeNumber: "EMP-01" },
  ]);
  api.createApprovalWorkflow.mockResolvedValue({
    departmentId: finance.id,
    approvalType: 1,
  });
  renderPage();

  fireEvent.click(
    (await screen.findAllByRole("button", { name: "Create workflow" }))[0],
  );
  const dialog = await screen.findByRole("dialog");
  await within(dialog).findByRole("option", { name: "Ana Cruz (EMP-01)" });
  fireEvent.change(within(dialog).getByLabelText(/^Department/), {
    target: { value: finance.id },
  });
  fireEvent.change(within(dialog).getByLabelText(/^Workflow name/), {
    target: { value: "Finance approval" },
  });
  fireEvent.change(within(dialog).getByLabelText("Approver for step 1"), {
    target: { value: "approver-1" },
  });
  fireEvent.click(
    within(dialog).getByRole("button", { name: "Create workflow" }),
  );

  await waitFor(() =>
    expect(api.createApprovalWorkflow).toHaveBeenCalledWith({
      departmentId: finance.id,
      approvalType: 1,
      name: "Finance approval",
      steps: [{ approverEmployeeId: "approver-1", sequenceOrder: 1 }],
    }),
  );
  await waitFor(() =>
    expect(api.getApprovalWorkflowsByDepartment).toHaveBeenCalledWith(
      finance.id,
      undefined,
    ),
  );
});

it("hides management controls for a department the API marks read-only", async () => {
  api.getApprovalWorkflowDepartments.mockResolvedValue([
    engineering,
    { ...finance, canManage: false },
  ]);
  renderPage();

  await screen.findByRole("option", { name: /Finance/ });
  fireEvent.change(screen.getByLabelText("Select department"), {
    target: { value: finance.id },
  });
  await waitFor(() =>
    expect(api.getApprovalWorkflowsByDepartment).toHaveBeenCalledWith(
      finance.id,
      undefined,
    ),
  );
  expect(screen.queryByRole("button", { name: "Create workflow" })).toBeNull();
});

it("renders workflow status actions and ordered approvers", async () => {
  api.getApprovalWorkflowDepartments.mockResolvedValue([finance]);
  api.getApprovalWorkflowsByDepartment.mockResolvedValue([
    {
      id: "wf-active",
      departmentId: finance.id,
      approvalType: 1,
      name: "Finance requisition chain",
      isActive: true,
      createdAtUtc: "2026-01-01T00:00:00Z",
      updatedAtUtc: "2026-01-02T00:00:00Z",
      steps: [
        {
          id: "step-2",
          approverEmployeeId: "a2",
          approverEmployeeName: "Ben Lim",
          sequenceOrder: 2,
        },
        {
          id: "step-1",
          approverEmployeeId: "a1",
          approverEmployeeName: "Ana Cruz",
          sequenceOrder: 1,
        },
      ],
    },
    {
      id: "wf-inactive",
      departmentId: finance.id,
      approvalType: 2,
      name: "Finance PPMP chain",
      isActive: false,
      createdAtUtc: "2026-01-03T00:00:00Z",
      updatedAtUtc: "2026-01-04T00:00:00Z",
      steps: [
        {
          id: "step-3",
          approverEmployeeId: "a1",
          approverEmployeeName: "Ana Cruz",
          sequenceOrder: 1,
        },
      ],
    },
  ]);
  renderPage();

  await screen.findByText("Finance requisition chain");
  expect(screen.getByText("Ana Cruz · Ben Lim")).toBeTruthy();
  expect(screen.getByText("Finance PPMP chain")).toBeTruthy();
  expect(
    screen.getByRole("button", { name: "Edit Finance PPMP chain" }),
  ).toBeTruthy();
  expect(
    screen.queryByRole("button", { name: "Edit Finance requisition chain" }),
  ).toBeNull();
});

it("defaults organization-wide readers to all departments and loads every department", async () => {
  api.getApprovalWorkflowDepartments.mockResolvedValue([engineering, finance]);
  api.getApprovalWorkflowsByDepartment.mockImplementation(
    async (departmentId: string) =>
      departmentId === finance.id ? [financeWorkflow] : [],
  );
  renderPage();

  await screen.findByRole("option", { name: "All departments" });
  expect(
    (screen.getByLabelText("Select department") as HTMLSelectElement).value,
  ).toBe("all");
  await waitFor(() => {
    expect(api.getApprovalWorkflowsByDepartment).toHaveBeenCalledWith(
      finance.id,
      undefined,
    );
    expect(api.getApprovalWorkflowsByDepartment).toHaveBeenCalledWith(
      engineering.id,
      undefined,
    );
  });
  expect(
    await screen.findByText("All departments approval workflows"),
  ).toBeTruthy();
  expect(screen.getByRole("columnheader", { name: "Department" })).toBeTruthy();
  expect(screen.getByText("Finance approval")).toBeTruthy();
});

it("defaults department-scoped users to their own department without an all option", async () => {
  api.getApprovalWorkflowDepartments.mockResolvedValue([
    { ...finance, canManage: false },
  ]);
  renderPage();

  await screen.findByRole("option", { name: /Finance/ });
  expect(
    screen.queryByRole("option", { name: "All departments" }),
  ).toBeNull();
  expect(
    (screen.getByLabelText("Select department") as HTMLSelectElement).value,
  ).toBe(finance.id);
  await waitFor(() =>
    expect(api.getApprovalWorkflowsByDepartment).toHaveBeenCalledWith(
      finance.id,
      undefined,
    ),
  );
});
