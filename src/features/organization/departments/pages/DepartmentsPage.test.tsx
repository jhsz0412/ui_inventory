import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen } from "@testing-library/react"
import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

import DepartmentsPage from "@/features/organization/departments/pages/DepartmentsPage"
import { ApiError } from "@/services/api-error"

const hasPermissionMock = vi.hoisted(() =>
  vi.fn<(permission: string) => boolean>(),
)
const importDirectoryMock = vi.hoisted(() => vi.fn())
const refetchDepartmentsMock = vi.hoisted(() => vi.fn())

vi.mock("@/features/organization/shared/api/directory-spreadsheet-api", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/features/organization/shared/api/directory-spreadsheet-api")>(),
  importDirectory: importDirectoryMock,
}))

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
    departmentsQueryKey: ["organization", "departments"],
    useDepartments: () => ({
      data: [fixtures.department],
      isPending: false,
      isError: false,
      isSuccess: true,
      isFetching: false,
      error: null,
      refetch: refetchDepartmentsMock,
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
  importDirectoryMock.mockReset()
  refetchDepartmentsMock.mockReset()
})

function renderPage() {
  const queryClient = new QueryClient()
  render(
    <QueryClientProvider client={queryClient}>
      <DepartmentsPage />
    </QueryClientProvider>,
  )
  return queryClient
}

describe("DepartmentsPage permission visibility", () => {
  it("keeps read-only access while hiding create and update actions", () => {
    hasPermissionMock.mockImplementation(
      (permission) => permission === "departments.read",
    )

    renderPage()

    expect(screen.getByText("Finance")).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Add department" })).toBeNull()
    expect(screen.queryByRole("menu")).toBeNull()
    fireEvent.click(screen.getByRole("button", { name: "Actions" }))
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent))
      .toEqual(["Export", "Refresh"])

    fireEvent.click(screen.getByRole("menuitem", { name: "Refresh" }))
    expect(refetchDepartmentsMock).toHaveBeenCalledOnce()
    expect(screen.queryByRole("menu")).toBeNull()

    fireEvent.click(
      screen.getByRole("button", { name: "Open menu actions for Finance" }),
    )
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent))
      .toEqual(["View details"])
  })

  it("shows create and update actions when the permissions are granted", () => {
    hasPermissionMock.mockImplementation((permission) =>
      [
        "departments.read",
        "departments.create",
        "departments.update",
      ].includes(permission),
    )

    renderPage()

    expect(screen.getByRole("button", { name: "Add department" })).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Actions" }))
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent))
      .toEqual(["Import", "Export", "Refresh"])
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" })

    fireEvent.click(
      screen.getByRole("button", { name: "Open menu actions for Finance" }),
    )
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent))
      .toEqual([
        "View details",
        "Edit department",
        "Deactivate department",
      ])
  })

  it("shows row errors and refreshes departments after a successful retry", async () => {
    hasPermissionMock.mockReturnValue(true)
    importDirectoryMock
      .mockRejectedValueOnce(new ApiError("Check the workbook.", 422, {
        errors: [{ rowNumber: 3, column: "Status", message: "Invalid status." }],
      }))
      .mockResolvedValueOnce({ totalRows: 2, created: 1, updated: 0, unchanged: 1 })

    const queryClient = renderPage()
    const invalidate = vi.spyOn(queryClient, "invalidateQueries")
    fireEvent.click(screen.getByRole("button", { name: "Actions" }))
    fireEvent.click(screen.getByRole("menuitem", { name: "Import" }))
    expect(screen.queryByRole("menu")).toBeNull()
    expect(screen.getByRole("button", { name: "Download template" })).toBeTruthy()
    const file = new File(["workbook"], "departments.xlsx")
    fireEvent.change(screen.getByLabelText("Excel file (.xlsx)"), {
      target: { files: [file] },
    })
    fireEvent.click(screen.getByRole("button", { name: "Import departments" }))

    expect(await screen.findByText("Invalid status.")).toBeTruthy()
    expect(invalidate).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole("button", { name: "Import departments" }))

    expect(await screen.findByText("Import complete. 1 created, 0 updated, 1 unchanged.")).toBeTruthy()
    expect(importDirectoryMock).toHaveBeenCalledWith("departments", file)
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["organization", "departments"] })
  })
})
