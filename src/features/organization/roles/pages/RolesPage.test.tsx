import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import RolesPage from "@/features/organization/roles/pages/RolesPage";
import type { Role } from "@/features/organization/roles/types/role";
import type { Permission } from "@/features/organization/permissions/types/permission";
import type { User } from "@/features/organization/users/types/user";

const hasPermissionMock = vi.hoisted(() =>
  vi.fn<(permission: string) => boolean>(),
);
const refetchRolesMock = vi.hoisted(() => vi.fn());

const fixtures = vi.hoisted(() => ({
  roles: [
    {
      id: "role-1",
      name: "Administrator",
      description: "Full system access.",
      createdUtc: "2026-01-01T00:00:00Z",
    },
    {
      id: "role-2",
      name: "Inventory Clerk",
      description: "Receives and issues stock.",
      createdUtc: "2026-01-02T00:00:00Z",
    },
  ] as Role[],
  permissions: [
    {
      id: "p-1",
      code: "identity.roles.manage",
      name: "Manage roles",
      description: "Maintain roles.",
      createdUtc: "2026-01-01T00:00:00Z",
    },
    {
      id: "p-2",
      code: "inventory.stock.read",
      name: "Read stock",
      description: "View stock balances.",
      createdUtc: "2026-01-02T00:00:00Z",
    },
  ] as Permission[],
  assignedPermissions: [
    {
      id: "p-1",
      code: "identity.roles.manage",
      name: "Manage roles",
      description: "Maintain roles.",
      createdUtc: "2026-01-01T00:00:00Z",
    },
  ] as Permission[],
  users: [
    {
      id: "user-1",
      userName: "jdoe",
      email: "jdoe@example.com",
      employeeId: "emp-001",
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

vi.mock("@/features/organization/roles/hooks/use-roles", () => ({
  rolesQueryKey: ["organization", "roles"],
  useRoles: () => ({
    data: fixtures.roles,
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null,
    refetch: refetchRolesMock,
  }),
  useRole: (roleId: string) => {
    const role = fixtures.roles.find((candidate) => candidate.id === roleId);

    return {
      data: role,
      isPending: false,
      isError: false,
      isSuccess: Boolean(role),
      error: null,
      refetch: vi.fn(),
    };
  },
}));

vi.mock("@/features/organization/permissions/hooks/use-permissions", () => ({
  permissionsQueryKey: ["organization", "permissions"],
  usePermissions: () => ({
    data: fixtures.permissions,
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/features/organization/roles/hooks/use-role-permissions", () => ({
  rolePermissionsQueryKey: (roleId: string) => [
    "organization",
    "roles",
    roleId,
    "permissions",
  ],
  useRolePermissions: () => ({
    data: fixtures.assignedPermissions,
    isPending: false,
    isError: false,
    isSuccess: true,
    error: null,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/features/organization/users/hooks/use-user-roles", () => ({
  roleUsersQueryKey: (roleId: string) => [
    "organization",
    "roles",
    roleId,
    "users",
  ],
  useRoleUsers: () => ({
    data: fixtures.users,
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

function renderPage() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <RolesPage />
    </QueryClientProvider>,
  );
}

function grantOnly(...permissions: string[]) {
  hasPermissionMock.mockImplementation((permission) =>
    permissions.includes(permission),
  );
}

function openRowActions(roleLabel: string) {
  fireEvent.click(
    screen.getByRole("button", {
      name: `Open menu actions for ${roleLabel}`,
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
  refetchRolesMock.mockReset();
});

describe("RolesPage permission visibility", () => {
  it("keeps the directory readable while hiding management actions", async () => {
    grantOnly();

    renderPage();

    expect(screen.getByText("Administrator")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Add role" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Actions" }));
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["Refresh"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Refresh" }));
    expect(refetchRolesMock).toHaveBeenCalledOnce();

    openRowActions("Administrator");
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["View details"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "View details" }));

    const dialog = await screen.findByRole("dialog", { name: "Role details" });
    expect(within(dialog).getAllByText("Full system access.").length).toBeGreaterThan(0);
    expect(within(dialog).queryByRole("button", { name: "Edit role" })).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: "Manage permissions" }),
    ).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: "View assigned users" }),
    ).toBeNull();
  });

  it("shows actions matching granted identity permissions", () => {
    grantOnly(
      "identity.roles.manage",
      "identity.permissions.manage",
      "identity.users.roles.manage",
    );

    renderPage();

    expect(screen.getByRole("button", { name: "Add role" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Actions" }));
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["Import", "Export", "Refresh"]);
    closeOpenMenu();

    openRowActions("Administrator");
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual([
      "View details",
      "Manage permissions",
      "View assigned users",
      "Edit role",
      "Delete role",
    ]);
  });
});

describe("RolesPage toolbar and search", () => {
  it("filters roles by name and description and clears search", () => {
    grantOnly("identity.roles.manage");

    renderPage();

    const searchInput = screen.getByLabelText(
      "Search roles by name or description",
    );

    fireEvent.change(searchInput, { target: { value: "clerk" } });
    expect(screen.getByRole("row", { name: /Inventory Clerk/ })).toBeTruthy();
    expect(screen.queryByRole("row", { name: /Administrator/ })).toBeNull();

    fireEvent.change(searchInput, { target: { value: "system access" } });
    expect(screen.getByRole("row", { name: /Administrator/ })).toBeTruthy();
    expect(screen.queryByRole("row", { name: /Inventory Clerk/ })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
    expect(screen.getByRole("row", { name: /Administrator/ })).toBeTruthy();
    expect(screen.getByRole("row", { name: /Inventory Clerk/ })).toBeTruthy();
  });
});

describe("RolesPage dialogs and sheets", () => {
  it("opens create, edit, and delete dialogs from the agreed entry points", async () => {
    grantOnly("identity.roles.manage");

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Add role" }));
    expect(
      await screen.findByRole("dialog", { name: "Add role" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    openRowActions("Administrator");
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit role" }));
    expect(
      await screen.findByRole("dialog", { name: "Edit role" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    openRowActions("Administrator");
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete role" }));
    expect(
      await screen.findByRole("dialog", { name: "Delete role?" }),
    ).toBeTruthy();
  });

  it("opens the role details sheet with quick actions", async () => {
    grantOnly(
      "identity.roles.manage",
      "identity.permissions.manage",
      "identity.users.roles.manage",
    );

    renderPage();

    openRowActions("Administrator");
    fireEvent.click(screen.getByRole("menuitem", { name: "View details" }));

    const dialog = await screen.findByRole("dialog", { name: "Role details" });
    expect(
      within(dialog).getByRole("button", { name: "Manage permissions" }),
    ).toBeTruthy();
    expect(
      within(dialog).getByRole("button", { name: "View assigned users" }),
    ).toBeTruthy();
    expect(
      within(dialog).getByRole("button", { name: "Edit role" }),
    ).toBeTruthy();
  });

  it("opens the manage permissions sheet with module filtering and removal confirmation", async () => {
    grantOnly("identity.permissions.manage");

    renderPage();

    openRowActions("Administrator");
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Manage permissions" }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: "Manage permissions",
    });
    expect(within(dialog).getByText("1 of 2 selected")).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: /^Inventory/ }));
    expect(within(dialog).getByText("inventory.stock.read")).toBeTruthy();
    expect(within(dialog).queryByText("identity.roles.manage")).toBeNull();

    fireEvent.click(
      within(dialog).getByRole("button", { name: /^All modules/ }),
    );
    fireEvent.click(
      within(dialog).getByRole("checkbox", { name: /identity\.roles\.manage/ }),
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save changes" }),
    );
    expect(
      within(dialog).getByText(/This save removes 1 permission from Administrator/),
    ).toBeTruthy();
  });

  it("opens the assigned users sheet from the row actions menu", async () => {
    grantOnly("identity.users.roles.manage");

    renderPage();

    openRowActions("Administrator");
    fireEvent.click(
      screen.getByRole("menuitem", { name: "View assigned users" }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: "Assigned users",
    });
    expect(within(dialog).getByText("jdoe")).toBeTruthy();
    expect(within(dialog).getByText("jdoe@example.com")).toBeTruthy();
  });
});
