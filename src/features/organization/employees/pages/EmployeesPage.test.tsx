import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";

import EmployeesPage from "@/features/organization/employees/pages/EmployeesPage";
import type { Employee } from "@/features/organization/employees/types/employee";
import type { User } from "@/features/organization/users/types/user";

const hasPermissionMock = vi.hoisted(() =>
  vi.fn<(permission: string) => boolean>(),
);
const refetchEmployeesMock = vi.hoisted(() => vi.fn());

const fixtures = vi.hoisted(() => ({
  employees: [
    {
      id: "emp-1",
      employeeNumber: "EMP-001",
      firstName: "Jane",
      lastName: "Doe",
      middleName: null,
      workEmail: "jane@example.com",
      contactNumber: "09171234567",
      departmentId: "dept-1",
      positionId: "pos-1",
      isActive: true,
      createdAtUtc: "2026-01-01T00:00:00Z",
      hasProfilePicture: false,
      profilePictureUpdatedAtUtc: null,
      hasSignatureImage: false,
      signatureImageUpdatedAtUtc: null,
    },
    {
      id: "emp-2",
      employeeNumber: "EMP-002",
      firstName: "Alex",
      lastName: "Smith",
      middleName: null,
      workEmail: null,
      contactNumber: null,
      departmentId: "dept-2",
      positionId: null,
      isActive: false,
      createdAtUtc: "2026-01-02T00:00:00Z",
      hasProfilePicture: false,
      profilePictureUpdatedAtUtc: null,
      hasSignatureImage: false,
      signatureImageUpdatedAtUtc: null,
    },
  ] as Employee[],
  departments: [
    { id: "dept-1", code: "IT", name: "IT Department", isActive: true },
    { id: "dept-2", code: "HR", name: "HR Department", isActive: true },
  ],
  positions: [{ id: "pos-1", code: "DEV", name: "Developer", isActive: true }],
  users: [
    {
      id: "user-1",
      userName: "jdoe",
      email: "jane@example.com",
      employeeId: "emp-1",
      isActive: true,
      createdUtc: "2026-01-01T00:00:00Z",
    },
  ] as User[],
}));

vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({
    permissions: new Set<string>(),
    hasPermission: hasPermissionMock,
    hasAnyPermission: () => false,
    hasAllPermissions: () => false,
  }),
}));

vi.mock("@/features/organization/employees/hooks/use-employees", () => ({
  employeesQueryKey: ["organization", "employees"],
  useEmployees: () => ({
    data: fixtures.employees,
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null,
    refetch: refetchEmployeesMock,
  }),
  useEmployee: (employeeId: string) => {
    const employee = fixtures.employees.find((e) => e.id === employeeId);
    return {
      data: employee,
      isPending: false,
      isError: false,
      isSuccess: Boolean(employee),
      error: null,
      refetch: vi.fn(),
    };
  },
}));

vi.mock("@/features/organization/departments/hooks/use-departments", () => ({
  departmentsQueryKey: ["organization", "departments"],
  useDepartments: () => ({
    data: fixtures.departments,
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/features/organization/positions/hooks/use-positions", () => ({
  positionsQueryKey: ["organization", "positions"],
  usePositions: () => ({
    data: fixtures.positions,
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/features/organization/users/hooks/use-users", () => ({
  usersQueryKey: ["organization", "users"],
  useUsers: () => ({
    data: fixtures.users,
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
}));

vi.mock(
  "@/features/organization/employees/api/employee-import-export-api",
  () => ({
    exportEmployees: vi.fn(),
    downloadEmployeeTemplate: vi.fn(),
    importEmployees: vi.fn(),
  }),
);

function renderPage(initialEntry = "/organization/employees") {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <EmployeesPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function grantOnly(...permissions: string[]) {
  hasPermissionMock.mockImplementation((permission) =>
    permissions.includes(permission),
  );
}

function openRowActions(employeeLabel: string) {
  fireEvent.click(
    screen.getByRole("button", {
      name: `Open menu actions for ${employeeLabel}`,
    }),
  );
}

beforeEach(() => {
  hasPermissionMock.mockReset();
  refetchEmployeesMock.mockReset();
});

describe("EmployeesPage permission visibility", () => {
  it("keeps the directory readable while hiding management actions", async () => {
    grantOnly("employees.read");

    renderPage();

    expect(screen.getByText("EMP-001")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Add employee" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Actions" }));
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["Export", "Refresh"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Refresh" }));
    expect(refetchEmployeesMock).toHaveBeenCalledOnce();

    openRowActions("Doe, Jane");
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["View details", "View user account"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "View details" }));

    const dialog = await screen.findByRole("dialog", {
      name: "Employee details",
    });
    expect(within(dialog).getByText("IT Department")).toBeTruthy();
    expect(
      within(dialog).queryByRole("button", { name: "Edit employee" }),
    ).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: "Deactivate" }),
    ).toBeNull();
  });

  it("shows management actions when employees.manage is granted", () => {
    grantOnly("employees.read", "employees.manage");

    renderPage();

    expect(screen.getByRole("button", { name: "Add employee" })).toBeTruthy();

    openRowActions("Doe, Jane");
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual([
      "View details",
      "View user account",
      "Edit employee",
      "Deactivate employee",
    ]);
  });
});

describe("EmployeesPage filters", () => {
  it("filters by status tab, department, and search query", () => {
    grantOnly("employees.read", "employees.manage");

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: /^Inactive/ }));
    expect(screen.getByRole("row", { name: /EMP-002/ })).toBeTruthy();
    expect(screen.queryByRole("row", { name: /EMP-001/ })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /^All/ }));
    fireEvent.change(
      screen.getByLabelText("Filter employees by department"),
      { target: { value: "dept-1" } },
    );
    expect(screen.getByRole("row", { name: /EMP-001/ })).toBeTruthy();
    expect(screen.queryByRole("row", { name: /EMP-002/ })).toBeNull();

    fireEvent.change(
      screen.getByLabelText("Search employees by number or name"),
      { target: { value: "Jane" } },
    );
    expect(screen.getByRole("row", { name: /EMP-001/ })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByRole("row", { name: /EMP-002/ })).toBeTruthy();
  });
});

describe("EmployeesPage dialogs and sheets", () => {
  it("opens create, edit, and status dialogs and deep-linked details sheet", async () => {
    grantOnly("employees.read", "employees.manage");

    renderPage("/organization/employees?employeeId=emp-1");

    const details = await screen.findByRole("dialog", {
      name: "Employee details",
    });
    expect(within(details).getByText("EMP-001")).toBeTruthy();
    fireEvent.click(within(details).getByRole("button", { name: "Close" }));

    fireEvent.click(screen.getByRole("button", { name: "Add employee" }));
    expect(
      await screen.findByRole("dialog", { name: "Add employee" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    openRowActions("Doe, Jane");
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit employee" }));
    expect(
      await screen.findByRole("dialog", { name: "Edit employee" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    openRowActions("Doe, Jane");
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Deactivate employee" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Deactivate employee?" }),
    ).toBeTruthy();
  });
});
