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
}))

const fixtures = vi.hoisted(() => ({
  groups: [
    {
      id: "group-1",
      code: "ADMIN",
      name: "Administrators",
      isActive: true,
      createdAtUtc: "2026-01-01T00:00:00Z",
    },
  ],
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
  ] as MenuItem[],
  assigned: [] as MenuItem[],
}))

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
  getAssignedMenuItems: () => Promise.resolve(fixtures.assigned),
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
  fixtures.assigned = [fixtures.items[0]]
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
})
