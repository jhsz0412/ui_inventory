import type { ReactNode } from "react"
import { describe, expect, it, vi } from "vitest"
import { renderHook } from "@testing-library/react"

import { AuthContext } from "@/features/auth/hooks/auth-context"
import { usePermissions } from "@/features/auth/hooks/use-permissions"
import type { AuthContextValue } from "@/features/auth/hooks/auth-context"

function encodeBase64Url(value: string): string {
  return btoa(value)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")
}

function makeToken(permissions: string[]): string {
  const payload = encodeBase64Url(JSON.stringify({ permission: permissions }))

  return `header.${payload}.signature`
}

function makeWrapper(accessToken: string | null) {
  const value: AuthContextValue = {
    user: accessToken
      ? {
          id: "user-1",
          employeeId: "employee-1",
          userName: "admin",
          email: "admin@example.com",
        }
      : null,
    accessToken,
    isAuthenticated: accessToken !== null,
    isInitializing: false,
    login: vi.fn(),
    logout: vi.fn(),
  }

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    )
  }
}

describe("usePermissions", () => {
  it("checks single permissions from the access token", () => {
    const { result } = renderHook(() => usePermissions(), {
      wrapper: makeWrapper(makeToken(["departments.read"])),
    })

    expect(result.current.hasPermission("departments.read")).toBe(true)
    expect(result.current.hasPermission("departments.update")).toBe(false)
  })

  it("checks any and all permission groups", () => {
    const { result } = renderHook(() => usePermissions(), {
      wrapper: makeWrapper(
        makeToken(["departments.read", "employees.read"]),
      ),
    })

    expect(
      result.current.hasAnyPermission(["groups.read", "employees.read"]),
    ).toBe(true)
    expect(
      result.current.hasAnyPermission(["groups.read", "positions.read"]),
    ).toBe(false)
    expect(
      result.current.hasAllPermissions(["departments.read", "employees.read"]),
    ).toBe(true)
    expect(
      result.current.hasAllPermissions(["departments.read", "groups.read"]),
    ).toBe(false)
  })

  it("treats empty permission lists consistently", () => {
    const { result } = renderHook(() => usePermissions(), {
      wrapper: makeWrapper(makeToken([])),
    })

    expect(result.current.hasAnyPermission([])).toBe(false)
    expect(result.current.hasAllPermissions([])).toBe(true)
  })

  it("grants nothing when the token is missing or malformed", () => {
    const missing = renderHook(() => usePermissions(), {
      wrapper: makeWrapper(null),
    })

    expect(missing.result.current.hasPermission("departments.read")).toBe(false)

    const malformed = renderHook(() => usePermissions(), {
      wrapper: makeWrapper("not-a-jwt"),
    })

    expect(malformed.result.current.hasPermission("departments.read")).toBe(
      false,
    )
    expect(
      malformed.result.current.hasAllPermissions(["departments.read"]),
    ).toBe(false)
  })
})
