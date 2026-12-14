import type { ReactNode } from "react"
import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router-dom"

import PermissionRoute from "@/app/router/PermissionRoute"
import { AuthContext } from "@/features/auth/hooks/auth-context"
import type { AuthContextValue } from "@/features/auth/hooks/auth-context"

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

function renderRoute(accessToken: string) {
  const value: AuthContextValue = {
    user: {
      id: "user-1",
      employeeId: "employee-1",
      userName: "admin",
      email: "admin@example.com",
    },
    accessToken,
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
    <Wrapper>
      <MemoryRouter initialEntries={["/organization/users"]}>
        <Routes>
          <Route path="/login" element={<p>login page</p>} />
          <Route
            element={
              <PermissionRoute permission="identity.users.manage" />
            }
          >
            <Route
              path="/organization/users"
              element={<p>users page</p>}
            />
          </Route>
        </Routes>
      </MemoryRouter>
    </Wrapper>,
  )
}

describe("PermissionRoute", () => {
  it("renders the nested route when the permission claim is present", () => {
    renderRoute(makeToken(["identity.users.manage"]))

    expect(screen.getByText("users page")).toBeTruthy()
  })

  it("shows a Forbidden state instead of redirecting to login", () => {
    renderRoute(makeToken(["employees.read"]))

    expect(
      screen.getByText("You do not have permission to view this page"),
    ).toBeTruthy()
    expect(
      screen.getByText(/requires the identity\.users\.manage permission/),
    ).toBeTruthy()
    expect(screen.queryByText("users page")).toBeNull()
    expect(screen.queryByText("login page")).toBeNull()
  })

  it("shows a Forbidden state when the token is missing", () => {
    renderRoute("")

    expect(
      screen.getByText("You do not have permission to view this page"),
    ).toBeTruthy()
    expect(screen.queryByText("login page")).toBeNull()
  })
})
