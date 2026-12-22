import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import PermissionsPage from "@/features/organization/permissions/pages/PermissionsPage";
import type { Permission } from "@/features/organization/permissions/types/permission";
import type { Role } from "@/features/organization/roles/types/role";

const hasPermissionMock = vi.hoisted(() =>
  vi.fn<(permission: string) => boolean>(),
);
const refetchPermissionsMock = vi.hoisted(() => vi.fn());

const fixtures = vi.hoisted(() => ({
  permissions: [
    {
      id: "p-1",
      code: "identity.permissions.manage",
      name: "Manage permissions",
      description: "Maintain the permission catalog.",
      createdUtc: "2026-01-01T00:00:00Z",
    },
    {
      id: "p-2",
      code: "inventory.items.read",
      name: "Read items",
      description: "View inventory items.",
      createdUtc: "2026-01-02T00:00:00Z",
    },
    {
      id: "p-3",
      code: "navigation.menus.read",
      name: "Read menus",
      description: null,
      createdUtc: "2026-01-03T00:00:00Z",
    },
  ] as Permission[],
  roles: [
    {
      id: "role-1",
      name: "Administrator",
      description: "Full system access.",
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

vi.mock("@/features/organization/permissions/hooks/use-permissions", () => ({
  permissionsQueryKey: ["organization", "permissions"],
  usePermissions: () => ({
    data: fixtures.permissions,
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null,
    refetch: refetchPermissionsMock,
  }),
  usePermission: (permissionId: string) => {
    const permission = fixtures.permissions.find(
      (candidate) => candidate.id === permissionId,
    );

    return {
      data: permission,
      isPending: false,
      isError: false,
      isSuccess: Boolean(permission),
      error: null,
      refetch: vi.fn(),
    };
  },
}));

vi.mock("@/features/organization/roles/hooks/use-role-permissions", () => ({
  permissionRolesQueryKey: (permissionId: string) => [
    "organization",
    "permissions",
    permissionId,
    "roles",
  ],
  usePermissionRoles: () => ({
    data: fixtures.roles,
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
      <PermissionsPage />
    </QueryClientProvider>,
  );
}

function grantOnly(...permissions: string[]) {
  hasPermissionMock.mockImplementation((permission) =>
    permissions.includes(permission),
  );
}

function openRowActions(permissionLabel: string) {
  fireEvent.click(
    screen.getByRole("button", {
      name: `Open menu actions for ${permissionLabel}`,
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
  refetchPermissionsMock.mockReset();
});

describe("PermissionsPage permission visibility", () => {
  it("keeps the catalog readable while hiding management actions", async () => {
    grantOnly();

    renderPage();

    expect(screen.getByText("Manage permissions")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Add permission" }),
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Actions" }));
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent))
      .toEqual(["Refresh"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Refresh" }));
    expect(refetchPermissionsMock).toHaveBeenCalledOnce();

    openRowActions("Manage permissions");
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent))
      .toEqual(["View details"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "View details" }));

    const dialog = await screen.findByRole("dialog", {
      name: "Permission details",
    });
    expect(
      within(dialog).getByText("Maintain the permission catalog."),
    ).toBeTruthy();
    expect(
      within(dialog).queryByRole("button", { name: "Edit permission" }),
    ).toBeNull();
  });

  it("shows management actions when identity.permissions.manage is granted", () => {
    grantOnly("identity.permissions.manage");

    renderPage();

    expect(
      screen.getByRole("button", { name: "Add permission" }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Actions" }));
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent))
      .toEqual(["Import", "Export", "Refresh"]);
    closeOpenMenu();

    openRowActions("Manage permissions");
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent))
      .toEqual([
        "View details",
        "View assigned roles",
        "Edit permission",
        "Delete permission",
      ]);
  });
});

describe("PermissionsPage toolbar and filters", () => {
  it("filters by module and search query", () => {
    grantOnly("identity.permissions.manage");

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: /^Inventory/ }));
    expect(
      screen.getByRole("row", { name: /Read items/ }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("row", { name: /Manage permissions/ }),
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /^All modules/ }));
    expect(
      screen.getByRole("row", { name: /Manage permissions/ }),
    ).toBeTruthy();
    expect(screen.getByRole("row", { name: /Read menus/ })).toBeTruthy();

    fireEvent.change(
      screen.getByLabelText(
        "Search permissions by code, name, or description",
      ),
      { target: { value: "catalog" } },
    );
    expect(
      screen.getByRole("row", { name: /Manage permissions/ }),
    ).toBeTruthy();
    expect(screen.queryByRole("row", { name: /Read items/ })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByRole("row", { name: /Read items/ })).toBeTruthy();
    expect(screen.getByRole("row", { name: /Read menus/ })).toBeTruthy();
  });
});

describe("PermissionsPage dialogs and sheets", () => {
  it("opens create, edit, and delete dialogs from the agreed entry points", async () => {
    grantOnly("identity.permissions.manage");

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Add permission" }));
    expect(
      await screen.findByRole("dialog", { name: "Add permission" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    openRowActions("Manage permissions");
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit permission" }));
    expect(
      await screen.findByRole("dialog", { name: "Edit permission" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    openRowActions("Manage permissions");
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete permission" }));
    expect(
      await screen.findByRole("dialog", { name: "Delete permission?" }),
    ).toBeTruthy();
  });

  it("opens the assigned roles sheet from the row actions menu", async () => {
    grantOnly("identity.permissions.manage");

    renderPage();

    openRowActions("Manage permissions");
    fireEvent.click(
      screen.getByRole("menuitem", { name: "View assigned roles" }),
    );

    const dialog = await screen.findByRole("dialog", {
      name: "Assigned roles",
    });
    expect(within(dialog).getByText("Administrator")).toBeTruthy();
    expect(within(dialog).getByText("Full system access.")).toBeTruthy();
  });

  it("opens the permission details sheet with edit access", async () => {
    grantOnly("identity.permissions.manage");

    renderPage();

    openRowActions("Read menus");
    fireEvent.click(screen.getByRole("menuitem", { name: "View details" }));

    const dialog = await screen.findByRole("dialog", {
      name: "Permission details",
    });
    expect(
      within(dialog).getAllByText("navigation.menus.read").length,
    ).toBeGreaterThan(0);
    expect(
      within(dialog).getByRole("button", { name: "Edit permission" }),
    ).toBeTruthy();
  });
});
