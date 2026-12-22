import { beforeEach, describe, expect, it, vi } from "vitest"
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { MemoryRouter } from "react-router-dom"

import MenuGroupAssignmentsPage from "@/features/menu/pages/MenuGroupAssignmentsPage"
import type { MenuItem } from "@/features/menu/types/menu-item"

const hasPermissionMock = vi.hoisted(() =>
  vi.fn<(permission: string) => boolean>(),
)

const apiMocks = vi.hoisted(() => ({
  assignMenuToGroup: vi.fn().mockResolvedValue(undefined),
  removeMenuFromGroup: vi.fn().mockResolvedValue(undefined),
  getAssignedMenuItems: vi.fn(),
}))

const fixtures = vi.hoisted(() => {
  const baseGroups = [
    {
      id: "group-1",
      code: "ADMIN",
      name: "Administrators",
      isActive: true,
      createdAtUtc: "2026-01-01T00:00:00Z",
    },
    {
      id: "group-2",
      code: "INV",
      name: "Inventory Clerks",
      isActive: true,
      createdAtUtc: "2026-01-01T00:00:00Z",
    },
    {
      id: "group-3",
      code: "OLD",
      name: "Archived Users",
      isActive: false,
      createdAtUtc: "2026-01-01T00:00:00Z",
    },
  ]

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
      id: "reports",
      name: "Reports",
      label: "Reports",
      route: "/reports",
      icon: "chart",
      parentMenuItemId: null,
      sortOrder: 2,
      isActive: true,
      createdAtUtc: "2026-01-01T00:00:00Z",
      updatedAtUtc: null,
    },
  ] as MenuItem[]

  return {
    baseGroups,
    groups: baseGroups,
    baseItems,
    items: baseItems,
    assigned: [] as MenuItem[],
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

vi.mock("@/features/menu/hooks/use-menu-groups", () => ({
  menuGroupsQueryKey: ["menu-groups"],
  useMenuGroups: () => ({
    data: fixtures.groups,
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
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
}))

vi.mock("@/features/menu/api/menu-api", () => ({
  assignMenuToGroup: apiMocks.assignMenuToGroup,
  removeMenuFromGroup: apiMocks.removeMenuFromGroup,
  getAssignedMenuItems: apiMocks.getAssignedMenuItems,
}))

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        <MenuGroupAssignmentsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

function grantOnly(...permissions: string[]) {
  hasPermissionMock.mockImplementation((permission) =>
    permissions.includes(permission),
  )
}

beforeEach(() => {
  hasPermissionMock.mockReset()
  apiMocks.assignMenuToGroup.mockClear()
  apiMocks.removeMenuFromGroup.mockClear()
  fixtures.groups = fixtures.baseGroups
  fixtures.items = fixtures.baseItems
  fixtures.assigned = [fixtures.items[0]]
  apiMocks.getAssignedMenuItems.mockReset()
  apiMocks.getAssignedMenuItems.mockImplementation(() =>
    Promise.resolve(fixtures.assigned),
  )
})

describe("MenuGroupAssignmentsPage permission visibility", () => {
  it("loads assigned menus and hides assignment switches in read-only mode", async () => {
    grantOnly("navigation.menus.read")

    renderPage()

    expect(await screen.findByText("Assigned · Active")).toBeTruthy()
    expect(screen.getByText("Not assigned")).toBeTruthy()
    expect(
      screen.queryByRole("switch", { name: "Remove Items" }),
    ).toBeNull()
    expect(
      screen.queryByRole("switch", { name: "Assign Reports" }),
    ).toBeNull()
  })

  it("uses the assignment endpoints when the update permission is granted", async () => {
    grantOnly("navigation.menus.read", "navigation.menus.update")

    renderPage()

    const assignSwitch = await screen.findByRole("switch", {
      name: "Assign Reports",
    })

    fireEvent.click(assignSwitch)

    await waitFor(() => {
      expect(apiMocks.assignMenuToGroup).toHaveBeenCalledWith(
        "group-1",
        "reports",
      )
    })

    const removeSwitch = screen.getByRole("switch", { name: "Remove Items" })
    fireEvent.click(removeSwitch)

    await waitFor(() => {
      expect(apiMocks.removeMenuFromGroup).toHaveBeenCalledWith(
        "group-1",
        "items",
      )
    })
  })

  it("renders links to both menu workspace pages", async () => {
    grantOnly("navigation.menus.read")

    renderPage()

    expect(
      screen.getByRole("link", { name: "Menu Items" }).getAttribute("href"),
    ).toBe("/settings/menu-items")
    expect(
      screen.getByRole("link", { name: "Group Access" }).getAttribute("href"),
    ).toBe("/settings/menu-groups")
    expect(await screen.findByText("Assigned · Active")).toBeTruthy()
  })
})

describe("MenuGroupAssignmentsPage two-pane workspace", () => {
  it("searches and selects an active group", async () => {
    grantOnly("navigation.menus.read")

    renderPage()

    expect(await screen.findByText("Assigned · Active")).toBeTruthy()
    expect(
      screen.getByRole("heading", { name: "Administrators" }),
    ).toBeTruthy()

    const groupSearch = screen.getByRole("searchbox", {
      name: "Search groups",
    })
    fireEvent.change(groupSearch, { target: { value: "Inventory" } })

    expect(
      screen.queryByRole("button", { name: /Administrators/ }),
    ).toBeNull()
    const inventoryGroup = screen.getByRole("button", {
      name: /Inventory Clerks/,
    })
    fireEvent.click(inventoryGroup)

    expect(
      screen.getByRole("heading", { name: "Inventory Clerks" }),
    ).toBeTruthy()
    expect(inventoryGroup.getAttribute("aria-pressed")).toBe("true")

    // Inactive groups stay visible for reference but cannot be selected.
    fireEvent.change(groupSearch, { target: { value: "" } })
    const archivedGroup = screen.getByRole("button", {
      name: /Archived Users/,
    })
    expect(archivedGroup.hasAttribute("disabled")).toBe(true)
  })

  it("filters menu items by assignment", async () => {
    grantOnly("navigation.menus.read")

    renderPage()

    expect(await screen.findByText("Assigned · Active")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: /^Assigned/ }))
    expect(screen.getByRole("row", { name: /InventoryItems/ })).toBeTruthy()
    expect(screen.queryByRole("row", { name: /Reports/ })).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: /^Unassigned/ }))
    expect(screen.queryByRole("row", { name: /InventoryItems/ })).toBeNull()
    expect(screen.getByRole("row", { name: /Reports/ })).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: /^Inactive/ }))
    expect(screen.queryByRole("row", { name: /InventoryItems/ })).toBeNull()
    expect(screen.queryByRole("row", { name: /Reports/ })).toBeNull()
    expect(
      screen.getByText("No menu items match these filters"),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: /^All/ }))
    expect(screen.getByRole("row", { name: /InventoryItems/ })).toBeTruthy()
    expect(screen.getByRole("row", { name: /Reports/ })).toBeTruthy()
  })

  it("collapses and expands child menu items", async () => {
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
    fixtures.assigned = [fixtures.items[1]]
    grantOnly("navigation.menus.read")

    renderPage()

    expect(await screen.findByText("Assigned · Active")).toBeTruthy()
    expect(
      screen.getByRole("row", { name: /MenuItems/ }),
    ).toBeTruthy()

    fireEvent.click(
      screen.getByRole("button", { name: "Collapse Settings" }),
    )
    expect(screen.queryByRole("row", { name: /MenuItems/ })).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "Expand Settings" }))
    expect(screen.getByRole("row", { name: /MenuItems/ })).toBeTruthy()
  })
})
