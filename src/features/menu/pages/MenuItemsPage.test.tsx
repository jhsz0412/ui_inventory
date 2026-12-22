import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, within } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { MemoryRouter } from "react-router-dom"

import MenuItemsPage from "@/features/menu/pages/MenuItemsPage"
import type { MenuItem } from "@/features/menu/types/menu-item"

const hasPermissionMock = vi.hoisted(() =>
  vi.fn<(permission: string) => boolean>(),
)

const fixtures = vi.hoisted(() => {
  const baseItems = [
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
  ] as MenuItem[]

  return {
    baseItems,
    items: baseItems,
  }
})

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
  useMenuItem: (menuItemId: string) => {
    const item = fixtures.items.find(
      (candidate) => candidate.id === menuItemId,
    )

    return {
      data: item,
      isPending: false,
      isError: false,
      isSuccess: Boolean(item),
      error: null,
      refetch: vi.fn(),
    }
  },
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
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <MenuItemsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function grantOnly(...permissions: string[]) {
  hasPermissionMock.mockImplementation((permission) =>
    permissions.includes(permission),
  )
}

function openRowActions(itemLabel: string) {
  fireEvent.click(
    screen.getByRole("button", {
      name: `Open menu actions for ${itemLabel}`,
    }),
  )
}

function closeOpenMenu() {
  const menu = screen.queryByRole("menu")

  if (menu) {
    fireEvent.keyDown(menu, { key: "Escape" })
  }
}

beforeEach(() => {
  hasPermissionMock.mockReset()
  fixtures.items = fixtures.baseItems
})

describe("MenuItemsPage permission visibility", () => {
  it("keeps the catalog readable while hiding mutation actions", () => {
    grantOnly("navigation.menus.read")

    renderPage()

    expect(screen.getByText("Items")).toBeTruthy()
    expect(
      screen.getByRole("button", { name: "Open menu actions for Items" }),
    ).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Actions" }))
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent))
      .toEqual(["Export", "Refresh"])
    closeOpenMenu()

    openRowActions("Items")
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["View details"])
    closeOpenMenu()

    openRowActions("Legacy")
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["View details"])
  })

  it("shows only the create action for navigation.menus.create", () => {
    grantOnly("navigation.menus.read", "navigation.menus.create")

    renderPage()

    expect(
      screen.getByRole("button", { name: "Add menu item" }),
    ).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Actions" }))
    expect(screen.queryByRole("menuitem", { name: "Add" })).toBeNull()
    expect(screen.queryByRole("menuitem", { name: "Import" })).toBeNull()
    closeOpenMenu()

    openRowActions("Items")
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["View details"])
  })

  it("shows edit and reactivate actions for navigation.menus.update", () => {
    grantOnly("navigation.menus.read", "navigation.menus.update")

    renderPage()

    expect(screen.queryByRole("button", { name: "Add menu item" })).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Actions" }))
    expect(screen.queryByRole("menuitem", { name: "Add" })).toBeNull()
    expect(screen.queryByRole("menuitem", { name: "Import" })).toBeNull()
    closeOpenMenu()

    openRowActions("Items")
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["View details", "Edit menu item"])
    closeOpenMenu()

    openRowActions("Legacy")
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["View details", "Edit menu item", "Reactivate menu item"])
  })

  it("shows only the deactivate action for navigation.menus.delete", () => {
    grantOnly("navigation.menus.read", "navigation.menus.delete")

    renderPage()

    openRowActions("Items")
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["View details", "Deactivate menu item"])
    closeOpenMenu()

    openRowActions("Legacy")
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["View details"])
    closeOpenMenu()

    fireEvent.click(screen.getByRole("button", { name: "Actions" }))
    expect(screen.queryByRole("menuitem", { name: "Add" })).toBeNull()
  })

  it("shows import with create and update permissions", () => {
    grantOnly("navigation.menus.read", "navigation.menus.create", "navigation.menus.update")
    renderPage()

    fireEvent.click(screen.getByRole("button", { name: "Actions" }))
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent))
      .toEqual(["Import", "Export", "Refresh"])
    fireEvent.click(screen.getByRole("menuitem", { name: "Import" }))
    expect(screen.getByRole("dialog", { name: "Import menu items" })).toBeTruthy()
    expect(screen.getByRole("button", { name: "Download template" })).toBeTruthy()
  })
})

describe("MenuItemsPage workspace navigation", () => {
  it("renders links to both menu workspace pages", () => {
    grantOnly("navigation.menus.read")
    renderPage()

    expect(
      screen.getByRole("link", { name: "Menu Items" }).getAttribute("href"),
    ).toBe("/settings/menu-items")
    expect(
      screen.getByRole("link", { name: "Group Access" }).getAttribute("href"),
    ).toBe("/settings/menu-groups")
  })
})

describe("MenuItemsPage row actions", () => {
  it("opens the menu item details side panel", async () => {
    grantOnly("navigation.menus.read", "navigation.menus.update")
    renderPage()

    openRowActions("Items")
    fireEvent.click(screen.getByRole("menuitem", { name: "View details" }))

    const dialog = await screen.findByRole("dialog", {
      name: "Menu item details",
    })
    expect(dialog).toBeTruthy()
    expect(within(dialog).getByText("Top-level")).toBeTruthy()
    expect(within(dialog).getByText("/inventory/items")).toBeTruthy()
    expect(
      within(dialog).getByRole("button", { name: "Edit menu item" }),
    ).toBeTruthy()
  })

  it("opens the edit dialog from the row actions menu", async () => {
    grantOnly("navigation.menus.read", "navigation.menus.update")
    renderPage()

    openRowActions("Items")
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit menu item" }))

    expect(
      await screen.findByRole("dialog", { name: "Edit menu item" }),
    ).toBeTruthy()
  })

  it("opens the reactivate dialog from the row actions menu", async () => {
    grantOnly("navigation.menus.read", "navigation.menus.update")
    renderPage()

    openRowActions("Legacy")
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Reactivate menu item" }),
    )

    expect(
      await screen.findByRole("dialog", { name: "Reactivate menu item?" }),
    ).toBeTruthy()
  })
})

describe("MenuItemsPage filtering and hierarchy", () => {
  it("filters menu items by status", () => {
    grantOnly("navigation.menus.read")
    renderPage()

    fireEvent.click(screen.getByRole("button", { name: /^Active/ }))
    expect(screen.getByRole("row", { name: /InventoryItems/ })).toBeTruthy()
    expect(screen.queryByRole("row", { name: /Legacy/ })).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: /^Inactive/ }))
    expect(screen.queryByRole("row", { name: /InventoryItems/ })).toBeNull()
    expect(screen.getByRole("row", { name: /Legacy/ })).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: /^All/ }))
    expect(screen.getByRole("row", { name: /InventoryItems/ })).toBeTruthy()
    expect(screen.getByRole("row", { name: /Legacy/ })).toBeTruthy()
  })

  it("collapses and expands child menu items", () => {
    fixtures.items = [
      {
        ...fixtures.baseItems[0],
        id: "settings",
        name: "Settings",
        label: "Settings",
        route: null,
        sortOrder: 0,
      },
      {
        ...fixtures.baseItems[0],
        id: "menu-items",
        name: "MenuItems",
        label: "Menu Items",
        parentMenuItemId: "settings",
        sortOrder: 1,
      },
    ]
    grantOnly("navigation.menus.read")
    renderPage()

    expect(screen.getByRole("row", { name: /MenuItems/ })).toBeTruthy()

    fireEvent.click(
      screen.getByRole("button", { name: "Collapse Settings" }),
    )
    expect(screen.queryByRole("row", { name: /MenuItems/ })).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "Expand Settings" }))
    expect(screen.getByRole("row", { name: /MenuItems/ })).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Collapse all" }))
    expect(screen.queryByRole("row", { name: /MenuItems/ })).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "Expand all" }))
    expect(screen.getByRole("row", { name: /MenuItems/ })).toBeTruthy()
  })
})
