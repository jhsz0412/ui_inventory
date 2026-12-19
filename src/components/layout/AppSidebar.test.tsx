import { useState } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, within } from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"

import AppSidebar from "@/components/layout/AppSidebar"
import type { MenuItem } from "@/features/menu/types/menu-item"
import { ApiError } from "@/services/api-error"

const menuQueryState = vi.hoisted(() => ({
  data: [] as MenuItem[],
  isPending: false,
  isError: false,
  isSuccess: true,
  isFetching: false,
  error: null as unknown,
}))

vi.mock("@/features/menu/hooks/use-menu-items", () => ({
  useMenuItems: () => ({
    ...menuQueryState,
    refetch: vi.fn(),
  }),
}))

function menuItem(
  overrides: Partial<MenuItem> & Pick<MenuItem, "id">,
): MenuItem {
  return {
    id: overrides.id,
    name: overrides.name ?? overrides.id,
    label: overrides.label ?? overrides.id,
    route: overrides.route ?? null,
    icon: overrides.icon ?? null,
    parentMenuItemId: overrides.parentMenuItemId ?? null,
    sortOrder: overrides.sortOrder ?? 0,
    isActive: overrides.isActive ?? true,
    createdAtUtc: "2026-01-01T00:00:00Z",
    updatedAtUtc: null,
  }
}

function renderSidebar({
  initialCollapsed = false,
  initialPath = "/",
  open = false,
}: {
  initialCollapsed?: boolean
  initialPath?: string
  open?: boolean
} = {}) {
  function SidebarHarness() {
    const [collapsed, setCollapsed] = useState(initialCollapsed)

    return (
      <MemoryRouter initialEntries={[initialPath]}>
        <AppSidebar
          open={open}
          collapsed={collapsed}
          onClose={vi.fn()}
          onToggleCollapsed={() => setCollapsed((value) => !value)}
        />
      </MemoryRouter>
    )
  }

  return render(<SidebarHarness />)
}

function mainNavigation() {
  return within(screen.getByRole("navigation", { name: "Main navigation" }))
}

function inventoryMenuItems(): MenuItem[] {
  return [
    menuItem({ id: "dashboard", label: "Dashboard", route: "/", sortOrder: 0 }),
    menuItem({ id: "inventory", label: "Inventory", sortOrder: 1 }),
    menuItem({
      id: "items",
      label: "Items",
      route: "/inventory/items",
      parentMenuItemId: "inventory",
      sortOrder: 1,
    }),
    menuItem({
      id: "categories",
      label: "Categories",
      route: "/inventory/categories",
      parentMenuItemId: "inventory",
      sortOrder: 2,
    }),
  ]
}

function requisitionsMenuItems(): MenuItem[] {
  return [
    menuItem({ id: "requisitions", label: "Requisitions", sortOrder: 1 }),
    menuItem({
      id: "requisition-overview",
      label: "Requisition Overview",
      route: "/requisitions/overview",
      parentMenuItemId: "requisitions",
      sortOrder: 0,
    }),
    menuItem({
      id: "requisition-list",
      label: "Department Requisitions",
      route: "/requisitions",
      parentMenuItemId: "requisitions",
      sortOrder: 10,
    }),
    menuItem({
      id: "requisition-tracking",
      label: "Requisition Tracking",
      route: "/requisitions/tracking",
      parentMenuItemId: "requisitions",
      sortOrder: 20,
    }),
  ]
}

beforeEach(() => {
  menuQueryState.data = []
  menuQueryState.isPending = false
  menuQueryState.isError = false
  menuQueryState.isSuccess = true
  menuQueryState.isFetching = false
  menuQueryState.error = null
})

describe("AppSidebar dynamic navigation", () => {
  it("renders the GSD logo image in the sidebar brand", () => {
    renderSidebar()

    const logo = screen.getByRole("img", {
      name: "GSD Inventory Management System logo",
    })
    expect(logo.getAttribute("src")).toBe("/gsd-img.png")
  })

  it("renders parent and child menus with children revealed on demand", () => {
    menuQueryState.data = [
      menuItem({ id: "inventory", label: "Inventory", sortOrder: 1 }),
      menuItem({
        id: "items",
        label: "Items",
        route: "/inventory/items",
        parentMenuItemId: "inventory",
        sortOrder: 2,
      }),
      menuItem({
        id: "categories",
        label: "Categories",
        route: "/inventory/categories",
        parentMenuItemId: "inventory",
        sortOrder: 1,
      }),
    ]

    renderSidebar()

    const navigation = mainNavigation()
    const groupButton = navigation.getByRole("button", { name: "Inventory" })

    expect(groupButton.getAttribute("aria-expanded")).toBe("false")
    expect(navigation.queryByRole("link", { name: "Items" })).toBeNull()

    fireEvent.click(groupButton)

    expect(
      navigation
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Categories", "Items"])
  })

  it("collapses to a compact rail with only parent menu icons", () => {
    menuQueryState.data = inventoryMenuItems()

    renderSidebar()

    fireEvent.click(mainNavigation().getByRole("button", { name: "Inventory" }))
    expect(mainNavigation().getByRole("link", { name: "Items" })).toBeTruthy()

    fireEvent.click(
      screen.getByRole("button", { name: "Collapse sidebar" }),
    )

    expect(
      screen.getByRole("button", { name: "Expand sidebar" }),
    ).toBeTruthy()
    expect(
      screen.queryByRole("button", { name: "Collapse sidebar" }),
    ).toBeNull()

    const collapsedNavigation = mainNavigation()
    expect(
      collapsedNavigation.getByRole("button", { name: "Inventory" }),
    ).toBeTruthy()
    expect(
      collapsedNavigation.getByRole("link", { name: "Dashboard" }),
    ).toBeTruthy()
    expect(
      collapsedNavigation.queryByRole("link", { name: "Items" }),
    ).toBeNull()
    expect(collapsedNavigation.queryByText("Inventory")).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "Expand sidebar" }))

    expect(
      screen.queryByRole("button", { name: "Expand sidebar" }),
    ).toBeNull()
    expect(
      screen.getByRole("button", { name: "Collapse sidebar" }),
    ).toBeTruthy()
    expect(mainNavigation().getByRole("link", { name: "Items" })).toBeTruthy()
  })

  it("opens the group and expands the sidebar when a collapsed parent icon is clicked", () => {
    menuQueryState.data = inventoryMenuItems()

    renderSidebar({ initialCollapsed: true })

    expect(
      screen.getByRole("button", { name: "Expand sidebar" }),
    ).toBeTruthy()

    fireEvent.click(
      mainNavigation().getByRole("button", { name: "Inventory" }),
    )

    expect(
      screen.queryByRole("button", { name: "Expand sidebar" }),
    ).toBeNull()
    expect(
      screen.getByRole("button", { name: "Collapse sidebar" }),
    ).toBeTruthy()
    expect(mainNavigation().getByRole("link", { name: "Items" })).toBeTruthy()
  })

  it("shows a parent title tooltip when hovering a collapsed rail icon", async () => {
    menuQueryState.data = inventoryMenuItems()

    renderSidebar({ initialCollapsed: true })

    const inventoryButton = mainNavigation().getByRole("button", {
      name: "Inventory",
    })
    fireEvent.pointerEnter(inventoryButton, { pointerType: "mouse" })
    fireEvent.mouseEnter(inventoryButton)

    const tooltip = await screen.findByRole("tooltip")
    expect(tooltip.textContent).toBe("Inventory")
  })

  it("keeps the full navigation visible in the mobile drawer while collapsed", () => {
    menuQueryState.data = inventoryMenuItems()

    renderSidebar({ initialCollapsed: true, open: true })

    expect(
      screen.queryByRole("button", { name: "Expand sidebar" }),
    ).toBeNull()
    expect(mainNavigation().getByText("Inventory")).toBeTruthy()
    expect(
      mainNavigation().getByRole("link", { name: "Dashboard" }),
    ).toBeTruthy()
    expect(screen.getByText("Central Warehouse Inventory")).toBeTruthy()
  })

  it("highlights only the most specific menu route for sibling pages", () => {
    menuQueryState.data = requisitionsMenuItems()

    renderSidebar({ initialPath: "/requisitions/overview" })

    const navigation = mainNavigation()
    fireEvent.click(
      navigation.getByRole("button", { name: "Requisitions" }),
    )

    const overviewLink = navigation.getByRole("link", {
      name: "Requisition Overview",
    })
    const departmentLink = navigation.getByRole("link", {
      name: "Department Requisitions",
    })

    expect(overviewLink.getAttribute("aria-current")).toBe("page")
    expect(overviewLink.className).toContain("bg-primary")
    expect(departmentLink.getAttribute("aria-current")).toBeNull()
    expect(departmentLink.className).not.toContain("bg-primary")
  })

  it("keeps the parent section active on nested detail routes without marking sibling menu routes", () => {
    menuQueryState.data = requisitionsMenuItems()

    renderSidebar({ initialPath: "/requisitions/tracking/req-1" })

    const navigation = mainNavigation()
    fireEvent.click(
      navigation.getByRole("button", { name: "Requisitions" }),
    )

    const trackingLink = navigation.getByRole("link", {
      name: "Requisition Tracking",
    })
    const departmentLink = navigation.getByRole("link", {
      name: "Department Requisitions",
    })

    expect(trackingLink.getAttribute("aria-current")).toBe("page")
    expect(trackingLink.className).toContain("bg-primary")
    expect(departmentLink.getAttribute("aria-current")).toBeNull()
    expect(departmentLink.className).not.toContain("bg-primary")
    expect(
      navigation
        .getByRole("button", { name: "Requisitions" })
        .className,
    ).toContain("bg-primary")
  })

  it("keeps Department Requisitions active on its exact route", () => {
    menuQueryState.data = requisitionsMenuItems()

    renderSidebar({ initialPath: "/requisitions" })

    const navigation = mainNavigation()
    fireEvent.click(
      navigation.getByRole("button", { name: "Requisitions" }),
    )

    const departmentLink = navigation.getByRole("link", {
      name: "Department Requisitions",
    })
    const overviewLink = navigation.getByRole("link", {
      name: "Requisition Overview",
    })

    expect(departmentLink.getAttribute("aria-current")).toBe("page")
    expect(departmentLink.className).toContain("bg-primary")
    expect(overviewLink.getAttribute("aria-current")).toBeNull()
    expect(overviewLink.className).not.toContain("bg-primary")
  })

  it("respects sort order for top-level menus", () => {
    menuQueryState.data = [
      menuItem({ id: "reports", label: "Reports", route: "/reports", sortOrder: 5 }),
      menuItem({ id: "items", label: "Items", route: "/items", sortOrder: 1 }),
    ]

    renderSidebar()

    expect(
      mainNavigation()
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Items", "Reports"])
  })

  it("does not render empty grouping parents", () => {
    menuQueryState.data = [
      menuItem({ id: "empty-group", label: "Empty group", sortOrder: 1 }),
    ]

    renderSidebar()

    expect(mainNavigation().queryByText("Empty group")).toBeNull()
    expect(screen.getByText("No active menu items are available.")).toBeTruthy()
  })

  it("shows an empty state without crashing when no menus are visible", () => {
    renderSidebar()

    expect(screen.getByText("No active menu items are available.")).toBeTruthy()
  })

  it("falls back safely for unknown icon names", () => {
    menuQueryState.data = [
      menuItem({
        id: "items",
        label: "Items",
        route: "/items",
        icon: "not-a-real-lucide-icon",
      }),
    ]

    renderSidebar()

    expect(mainNavigation().getByRole("link", { name: "Items" })).toBeTruthy()
  })

  it("shows a safe fallback for a 403 response", () => {
    menuQueryState.isError = true
    menuQueryState.isSuccess = false
    menuQueryState.error = new ApiError("Forbidden", 403)

    renderSidebar()

    expect(
      screen.getByText(
        "You do not have permission to view the navigation menu.",
      ),
    ).toBeTruthy()
    expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy()
  })

  it("shows a retryable error for an API failure", () => {
    menuQueryState.isError = true
    menuQueryState.isSuccess = false
    menuQueryState.error = new Error("Network unavailable")

    renderSidebar()

    expect(screen.getByText("Network unavailable")).toBeTruthy()
    expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy()
  })
})
