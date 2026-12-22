import type { ReactNode } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

import AppRouter from "@/app/router/AppRouter"
import { AuthContext } from "@/features/auth/hooks/auth-context"
import type { AuthContextValue } from "@/features/auth/hooks/auth-context"

vi.mock("@/components/layout/AppLayout", async () => {
  const { Outlet } = await import("react-router-dom")

  return { default: () => <Outlet /> }
})

vi.mock("@/features/menu/hooks/use-menu-items", () => ({
  menuItemsQueryKey: ["menu-items"],
  menuCatalogQueryKey: ["menu-items", "catalog"],
  assignedMenuItemsQueryKey: (groupId: string) => [
    "menu-items",
    "assigned-to-group",
    groupId,
  ],
  useMenuCatalog: () => ({
    data: [],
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
    data: [],
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
  }),
}))

function encodeBase64Url(value: string): string {
  return btoa(value)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")
}

function makeToken(permissions: string[]): string {
  return `header.${encodeBase64Url(
    JSON.stringify({ permission: permissions }),
  )}.signature`
}

function renderAt(path: string, permissions: string[]) {
  window.history.pushState({}, "", path)

  const value: AuthContextValue = {
    user: {
      id: "user-1",
      employeeId: "employee-1",
      userName: "admin",
      email: "admin@example.com",
    },
    accessToken: makeToken(permissions),
    isAuthenticated: true,
    isInitializing: false,
    login: vi.fn(),
    logout: vi.fn(),
  }

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    )
  }

  return render(
    <QueryClientProvider client={new QueryClient()}>
      <Wrapper><AppRouter /></Wrapper>
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  window.history.pushState({}, "", "/")
})

describe("menu administration route protection", () => {
  it("renders menu administration when navigation.menus.read is granted", async () => {
    renderAt("/settings/menu-items", ["navigation.menus.read"])

    expect(
      await screen.findByRole("heading", { name: "Menu Items" }),
    ).toBeTruthy()
    expect(screen.getByRole("button", { name: "Actions" })).toBeTruthy()
  })

  it("shows Forbidden instead of login for a user without the read permission", () => {
    renderAt("/settings/menu-items", ["employees.read"])

    expect(
      screen.getByText("You do not have permission to view this page"),
    ).toBeTruthy()
    expect(
      screen.getByText(/requires the navigation\.menus\.read permission/),
    ).toBeTruthy()
    expect(
      screen.queryByRole("heading", { name: "Menu Items" }),
    ).toBeNull()
  })

  it("protects the group assignment page with the same read permission", () => {
    renderAt("/settings/menu-groups", [])

    expect(
      screen.getByText("You do not have permission to view this page"),
    ).toBeTruthy()
    expect(
      screen.queryByRole("heading", { name: "Menu Items by Group" }),
    ).toBeNull()
  })
})
