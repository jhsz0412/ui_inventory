import { beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"

import MenuItemsPage from "@/features/menu/pages/MenuItemsPage"
import type { MenuItem } from "@/features/menu/types/menu-item"

const hasPermissionMock = vi.hoisted(() =>
  vi.fn<(permission: string) => boolean>(),
)

const fixtures = vi.hoisted(() => ({
  items: [
    {
      id: "items",
      name: "InventoryItems",
      label: "Items",
      route: "/inventory/items",
      icon: "package",
      parentMenuItemId: null,
      sortOrder: 1,
      isActive: true,
      createdAtUtc: "2026-01-01T00:00:00Z",
      updatedAtUtc: null,
    },
    {
      id: "legacy",
      name: "Legacy",
      label: "Legacy",
      route: "/legacy",
      icon: null,
      parentMenuItemId: null,
      sortOrder: 2,
      isActive: false,
      createdAtUtc: "2026-01-01T00:00:00Z",
      updatedAtUtc: null,
    },
  ] as MenuItem[],
}))

vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({
    permissions: new Set<string>(),
    hasPermission: hasPermissionMock,
    hasAnyPermission: () => false,
    hasAllPermissions: () => false,
  }),
}))

vi.mock("@/features/menu/hooks/use-menu-items", () => ({
  menuItemsQueryKey: ["menu-items"],
  assignedMenuItemsQueryKey: (groupId: string) => [
    "menu-items",
    "assigned-to-group",
    groupId,
  ],
  useMenuCatalog: () => ({
    data: fixtures.items,
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
  }),
  useMenuItem: () => ({
    data: undefined,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useMenuItems: () => ({
    data: fixtures.items,
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
  }),
}))

function renderPage() {
  return render(
    <MemoryRouter>
      <MenuItemsPage />
    </MemoryRouter>,
  )
}

function grantOnly(...permissions: string[]) {
  hasPermissionMock.mockImplementation((permission) =>
    permissions.includes(permission),
  )
}

beforeEach(() => {
  hasPermissionMock.mockReset()
})

describe("MenuItemsPage permission visibility", () => {
  it("keeps the catalog readable while hiding mutation actions", () => {
    grantOnly("navigation.menus.read")

    renderPage()

    expect(screen.getByText("Items")).toBeTruthy()
    expect(
      screen.getByRole("button", { name: "View details for Items" }),
    ).toBeTruthy()
    expect(
      screen.queryByRole("button", { name: "Add menu item" }),
    ).toBeNull()
    expect(screen.queryByRole("button", { name: "Edit Items" })).toBeNull()
    expect(
      screen.queryByRole("button", { name: "Deactivate Items" }),
    ).toBeNull()
    expect(
      screen.queryByRole("button", { name: "Reactivate Legacy" }),
    ).toBeNull()
  })

  it("shows only the create action for navigation.menus.create", () => {
    grantOnly("navigation.menus.read", "navigation.menus.create")

    renderPage()

    expect(
      screen.getByRole("button", { name: "Add menu item" }),
    ).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Edit Items" })).toBeNull()
    expect(
      screen.queryByRole("button", { name: "Deactivate Items" }),
    ).toBeNull()
  })

  it("shows edit and reactivate actions for navigation.menus.update", () => {
    grantOnly("navigation.menus.read", "navigation.menus.update")

    renderPage()

    expect(screen.getByRole("button", { name: "Edit Items" })).toBeTruthy()
    expect(
      screen.getByRole("button", { name: "Reactivate Legacy" }),
    ).toBeTruthy()
    expect(
      screen.queryByRole("button", { name: "Add menu item" }),
    ).toBeNull()
    expect(
      screen.queryByRole("button", { name: "Deactivate Items" }),
    ).toBeNull()
  })

  it("shows only the deactivate action for navigation.menus.delete", () => {
    grantOnly("navigation.menus.read", "navigation.menus.delete")

    renderPage()

    expect(
      screen.getByRole("button", { name: "Deactivate Items" }),
    ).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Edit Items" })).toBeNull()
    expect(
      screen.queryByRole("button", { name: "Reactivate Legacy" }),
    ).toBeNull()
    expect(
      screen.queryByRole("button", { name: "Add menu item" }),
    ).toBeNull()
  })
})
