import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";

import UsersPage from "@/features/organization/users/pages/UsersPage";
import type { User } from "@/features/organization/users/types/user";
import type { Employee } from "@/features/organization/employees/types/employee";
import type { Role } from "@/features/organization/roles/types/role";

const hasPermissionMock = vi.hoisted(() =>
  vi.fn<(permission: string) => boolean>(),
);
const refetchUsersMock = vi.hoisted(() => vi.fn());

const fixtures = vi.hoisted(() => ({
  users: [
    {
      id: "user-1",
      userName: "jdoe",
      email: "jdoe@example.com",
      employeeId: "emp-1",
      isActive: true,
      createdUtc: "2026-01-01T00:00:00Z",
    },
    {
      id: "user-2",
      userName: "asmith",
      email: "asmith@example.com",
      employeeId: "emp-2",
      isActive: false,
      createdUtc: "2026-01-02T00:00:00Z",
    },
  ] as User[],
  employees: [
    {
      id: "emp-1",
      employeeNumber: "EMP-001",
      firstName: "Jane",
      lastName: "Doe",
      middleName: null,
      workEmail: "jdoe@example.com",
      contactNumber: null,
      departmentId: "dept-1",
      positionId: null,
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
      workEmail: "asmith@example.com",
      contactNumber: null,
      departmentId: "dept-1",
      positionId: null,
      isActive: false,
      createdAtUtc: "2026-01-02T00:00:00Z",
      hasProfilePicture: false,
      profilePictureUpdatedAtUtc: null,
      hasSignatureImage: false,
      signatureImageUpdatedAtUtc: null,
    },
  ] as Employee[],
  roles: [
    {
      id: "role-1",
      name: "Administrator",
      description: "Full access.",
      createdUtc: "2026-01-01T00:00:00Z",
    },
    {
      id: "role-2",
      name: "Warehouse Staff",
      description: "Handles stock operations.",
      createdUtc: "2026-01-02T00:00:00Z",
    },
  ] as Role[],
  assignedRoles: [
    {
      id: "role-1",
      name: "Administrator",
      description: "Full access.",
      createdUtc: "2026-01-01T00:00:00Z",
    },
  ] as Role[],
}));

vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({
    permissions: new Set<string>(),
    hasPermission: hasPermissionMock,
    hasAnyPermission: () => false,
    hasAllPermissions: () => false,
  }),
}));

vi.mock("@/features/organization/users/hooks/use-users", () => ({
  usersQueryKey: ["organization", "users"],
  useUsers: () => ({
    data: fixtures.users,
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null,
    refetch: refetchUsersMock,
  }),
  useUser: (userId: string) => {
    const user = fixtures.users.find((candidate) => candidate.id === userId);

    return {
      data: user,
      isPending: false,
      isError: false,
      isSuccess: Boolean(user),
      error: null,
      refetch: vi.fn(),
    };
  },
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
    refetch: vi.fn(),
  }),
}));

vi.mock("@/features/organization/roles/hooks/use-roles", () => ({
  rolesQueryKey: ["organization", "roles"],
  useRoles: () => ({
    data: fixtures.roles,
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/features/organization/users/hooks/use-user-roles", () => ({
  userRolesQueryKey: (userId: string) => [
    "organization",
    "users",
    userId,
    "roles",
  ],
  useUserRoles: () => ({
    data: fixtures.assignedRoles,
    isPending: false,
    isError: false,
    isSuccess: true,
    error: null,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/features/organization/shared/api/identity-spreadsheet-api", () => ({
  downloadIdentityTemplate: vi.fn(),
  exportIdentityWorkbook: vi.fn(),
  importIdentityWorkbook: vi.fn(),
}));

function renderPage(initialEntry = "/organization/users") {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <UsersPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function grantOnly(...permissions: string[]) {
  hasPermissionMock.mockImplementation((permission) =>
    permissions.includes(permission),
  );
}

function openRowActions(userLabel: string) {
  fireEvent.click(
    screen.getByRole("button", {
      name: `Open menu actions for ${userLabel}`,
    }),
  );
}

function closeOpenMenu() {
  const menu = screen.queryByRole("menu");

  if (menu) {
    fireEvent.keyDown(menu, { key: "Escape" });
  }
}

beforeEach(() => {
  hasPermissionMock.mockReset();
  refetchUsersMock.mockReset();
});

describe("UsersPage permission visibility", () => {
  it("keeps the directory readable while hiding management actions", async () => {
    grantOnly();

    renderPage();

    expect(screen.getByText("jdoe")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Add user" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Actions" }));
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["Refresh"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Refresh" }));
    expect(refetchUsersMock).toHaveBeenCalledOnce();

    openRowActions("jdoe");
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["View details", "View employee"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "View details" }));

    const dialog = await screen.findByRole("dialog", { name: "User details" });
    expect(within(dialog).getByRole("button", { name: "View employee" })).toBeTruthy();
    expect(within(dialog).queryByRole("button", { name: "Manage roles" })).toBeNull();
    expect(within(dialog).queryByRole("button", { name: "Edit user" })).toBeNull();
    expect(within(dialog).queryByRole("button", { name: "Deactivate" })).toBeNull();
  });

  it("shows actions matching granted identity permissions", () => {
    grantOnly("identity.users.manage", "identity.users.roles.manage");

    renderPage();

    expect(screen.getByRole("button", { name: "Add user" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Actions" }));
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["Import", "Export", "Refresh"]);
    closeOpenMenu();

    openRowActions("jdoe");
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual([
      "View details",
      "View employee",
      "Manage roles",
      "Edit user",
      "Deactivate user",
    ]);
    closeOpenMenu();

    openRowActions("asmith");
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toContain("Activate user");
  });
});

describe("UsersPage status tabs and search", () => {
  it("filters by status tab and search query across user and linked employee", () => {
    grantOnly("identity.users.manage");

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: /^Inactive/ }));
    expect(screen.getByRole("row", { name: /asmith/ })).toBeTruthy();
    expect(screen.queryByRole("row", { name: /jdoe/ })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /^All/ }));
    expect(screen.getByRole("row", { name: /jdoe/ })).toBeTruthy();
    expect(screen.getByRole("row", { name: /asmith/ })).toBeTruthy();

    const searchInput = screen.getByLabelText(
      "Search users by username, email, or employee",
    );

    fireEvent.change(searchInput, { target: { value: "EMP-001" } });
    expect(screen.getByRole("row", { name: /jdoe/ })).toBeTruthy();
    expect(screen.queryByRole("row", { name: /asmith/ })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByRole("row", { name: /asmith/ })).toBeTruthy();
  });
});

describe("UsersPage dialogs and sheets", () => {
  it("opens create, edit, and status dialogs", async () => {
    grantOnly("identity.users.manage");

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Add user" }));
    expect(
      await screen.findByRole("dialog", { name: "Add user" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    openRowActions("jdoe");
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit user" }));
    expect(
      await screen.findByRole("dialog", { name: "Edit user" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    openRowActions("jdoe");
    fireEvent.click(screen.getByRole("menuitem", { name: "Deactivate user" }));
    expect(
      await screen.findByRole("dialog", { name: "Deactivate user?" }),
    ).toBeTruthy();
  });

  it("opens the details sheet via userId query parameter and displays quick actions", async () => {
    grantOnly("identity.users.manage", "identity.users.roles.manage");

    renderPage("/organization/users?userId=user-1");

    const dialog = await screen.findByRole("dialog", { name: "User details" });
    expect(within(dialog).getAllByText("jdoe@example.com").length).toBeGreaterThan(0);
    expect(within(dialog).getByRole("button", { name: "Manage roles" })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "View employee" })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Deactivate" })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Edit user" })).toBeTruthy();
  });

  it("opens the manage roles sheet with removal confirmation and chip remove dialog", async () => {
    grantOnly("identity.users.roles.manage");

    renderPage();

    openRowActions("jdoe");
    fireEvent.click(screen.getByRole("menuitem", { name: "Manage roles" }));

    const dialog = await screen.findByRole("dialog", { name: "Manage roles" });
    expect(within(dialog).getByText("1 of 2 selected")).toBeTruthy();

    fireEvent.click(
      within(dialog).getByRole("checkbox", { name: /Administrator/ }),
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save changes" }),
    );
    expect(
      within(dialog).getByText(/This save removes 1 role from jdoe/),
    ).toBeTruthy();

    fireEvent.click(
      within(dialog).getByRole("button", {
        name: "Remove role Administrator from jdoe",
      }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Remove role assignment?" }),
    ).toBeTruthy();
  });
});
