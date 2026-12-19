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

function renderSidebar() {
  return render(
    <MemoryRouter>
      <AppSidebar open={false} onClose={vi.fn()} />
    </MemoryRouter>,
  )
}

function mainNavigation() {
  return within(screen.getByRole("navigation", { name: "Main navigation" }))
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
