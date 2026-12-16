import { beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"

import DepartmentsPage from "@/features/organization/departments/pages/DepartmentsPage"

const hasPermissionMock = vi.hoisted(() =>
  vi.fn<(permission: string) => boolean>(),
)

const fixtures = vi.hoisted(() => ({
  department: {
    id: "dept-1",
    code: "FIN",
    name: "Finance",
    isActive: true,
    isProcessingDepartment: false,
    createdAtUtc: "2026-01-01T00:00:00Z",
  },
}))

vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({
    permissions: new Set<string>(),
    hasPermission: hasPermissionMock,
    hasAnyPermission: () => false,
    hasAllPermissions: () => false,
  }),
}))

vi.mock(
  "@/features/organization/departments/hooks/use-departments",
  () => ({
    useDepartments: () => ({
      data: [fixtures.department],
      isPending: false,
      isError: false,
      isSuccess: true,
      isFetching: false,
      error: null,
      refetch: vi.fn(),
    }),
    useDepartment: () => ({
      data: undefined,
      isPending: false,
      isError: false,
      isSuccess: false,
      isFetching: false,
      error: null,
      refetch: vi.fn(),
    }),
  }),
)

beforeEach(() => {
  hasPermissionMock.mockReset()
})

describe("DepartmentsPage permission visibility", () => {
  it("keeps read-only access while hiding create and update actions", () => {
    hasPermissionMock.mockImplementation(
      (permission) => permission === "departments.read",
    )

    render(<DepartmentsPage />)

    expect(screen.getByText("Finance")).toBeTruthy()
    expect(
      screen.queryByRole("button", { name: /add department/i }),
    ).toBeNull()
    expect(
      screen.queryByRole("button", { name: /edit finance/i }),
    ).toBeNull()
    expect(
      screen.queryByRole("button", { name: /deactivate finance/i }),
    ).toBeNull()
  })

  it("shows create and update actions when the permissions are granted", () => {
    hasPermissionMock.mockImplementation((permission) =>
      [
        "departments.read",
        "departments.create",
        "departments.update",
      ].includes(permission),
    )

    render(<DepartmentsPage />)

    expect(
      screen.getByRole("button", { name: /add department/i }),
    ).toBeTruthy()
    expect(
      screen.getByRole("button", { name: /edit finance/i }),
    ).toBeTruthy()
    expect(
      screen.getByRole("button", { name: /deactivate finance/i }),
    ).toBeTruthy()
  })
})
