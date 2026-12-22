import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  addGroupMembers,
  copyGroupMembers,
  removeGroupMember,
} from "@/features/organization/groups/api/group-member-api"
import {
  createDepartment,
  updateDepartment,
  updateDepartmentStatus,
} from "@/features/organization/departments/api/department-api"
import {
  createEmployee,
  updateEmployee,
  updateEmployeeStatus,
} from "@/features/organization/employees/api/employee-api"
import {
  downloadEmployeeImportTemplate,
  exportEmployees,
  importEmployees,
} from "@/features/organization/employees/api/employee-import-export-api"
import { updatePositionStatus } from "@/features/organization/positions/api/position-api"
import { createRole } from "@/features/organization/roles/api/role-api"
import { replaceRolePermissions } from "@/features/organization/roles/api/role-permission-api"
import {
  assignRoleToUser,
  removeRoleFromUser,
  replaceUserRoles,
} from "@/features/organization/users/api/user-role-api"
import { createPermission } from "@/features/organization/permissions/api/permission-api"
import { exportDirectory } from "@/features/organization/shared/api/directory-spreadsheet-api"
import {
  downloadIdentityTemplate,
  exportIdentityWorkbook,
  importIdentityWorkbook,
} from "@/features/organization/shared/api/identity-spreadsheet-api"

const API_BASE_URL = "http://localhost:5067"
const fetchMock = vi.fn<typeof fetch>()

function makeResponse(body: unknown = []): Response {
  return {
    status: 200,
    ok: true,
    headers: new Headers(),
    blob: async () => new Blob([]),
    text: async () => JSON.stringify(body),
  } as Response
}

function lastRequest() {
  const call = fetchMock.mock.calls.at(-1)
  expect(call).toBeDefined()

  const [url, init] = call as [RequestInfo | URL, RequestInit]

  return {
    url: String(url),
    method: init.method ?? "GET",
    body: init.body ? JSON.parse(String(init.body)) : undefined,
  }
}

beforeEach(() => {
  sessionStorage.clear()
  fetchMock.mockReset()
  fetchMock.mockResolvedValue(makeResponse())
  vi.stubGlobal("fetch", fetchMock)
})

describe("organization API contract", () => {
  it("exports filtered users and uploads existing-user workbooks as multipart data", async () => {
    await exportIdentityWorkbook("users", " EMP-001 ", "inactive")
    expect(lastRequest().url).toBe(
      `${API_BASE_URL}/api/identity/users/export?search=EMP-001&status=inactive`,
    )

    const file = new File(["users"], "users.xlsx")
    await importIdentityWorkbook("users", file)
    const [url, request] = fetchMock.mock.calls.at(-1)!
    expect(url).toBe(`${API_BASE_URL}/api/identity/users/import`)
    expect(request?.method).toBe("POST")
    expect((request?.body as FormData).get("file")).toBe(file)
  })

  it.each(["roles", "permissions"] as const)("downloads the %s template", async (resource) => {
    const template = await downloadIdentityTemplate(resource)
    expect(lastRequest().url).toBe(`${API_BASE_URL}/api/identity/${resource}/import-template`)
    expect(template.fileName).toBe(`${resource}-import-template.xlsx`)
  })

  it("replaces user roles with PUT and a roleIds payload", async () => {
    await replaceUserRoles("user-1", ["role-1", "role-2"])

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/identity/users/user-1/roles`,
      method: "PUT",
      body: { roleIds: ["role-1", "role-2"] },
    })
  })

  it("assigns and removes user roles with the documented paths", async () => {
    await assignRoleToUser("user-1", "role-1")

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/identity/users/user-1/roles`,
      method: "POST",
      body: { roleId: "role-1" },
    })

    await removeRoleFromUser("user-1", "role-1")

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/identity/users/user-1/roles/role-1`,
      method: "DELETE",
      body: undefined,
    })
  })

  it("replaces role permissions with PUT and a permissionIds payload", async () => {
    await replaceRolePermissions("role-1", ["permission-1"])

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/identity/roles/role-1/permissions`,
      method: "PUT",
      body: { permissionIds: ["permission-1"] },
    })
  })

  it("uses the group member endpoints and payloads", async () => {
    await addGroupMembers("group-1", {
      employeeIds: ["employee-1"],
      departmentId: null,
      includeAllEmployees: false,
    })

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/groups/group-1/members`,
      method: "POST",
      body: {
        employeeIds: ["employee-1"],
        departmentId: null,
        includeAllEmployees: false,
      },
    })

    await copyGroupMembers("group-1", "group-2")

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/groups/group-1/members/copy-from/group-2`,
      method: "POST",
      body: undefined,
    })

    await removeGroupMember("group-1", "employee-1")

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/groups/group-1/members/employee-1`,
      method: "DELETE",
      body: undefined,
    })
  })

  it("uses the department create, update, and status contracts", async () => {
    await createDepartment({ code: "FIN", name: "Finance" })

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/departments`,
      method: "POST",
      body: { code: "FIN", name: "Finance" },
    })

    await updateDepartment("dept-1", { code: "FIN", name: "Finance" })

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/departments/dept-1`,
      method: "PUT",
      body: { code: "FIN", name: "Finance" },
    })

    await updateDepartmentStatus("dept-1", false)

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/departments/dept-1/status`,
      method: "PATCH",
      body: { isActive: false },
    })
  })

  it("uses the employee, position, role, and permission contracts", async () => {
    await createEmployee({
      employeeNumber: "EMP-001",
      firstName: "Ada",
      lastName: "Lovelace",
      departmentId: "dept-1",
      positionId: null,
      middleName: null,
      workEmail: null,
      contactNumber: null,
    })

    const employeeCall = fetchMock.mock.calls.at(-1) as
      | [RequestInfo | URL, RequestInit]
      | undefined

    expect(employeeCall).toBeDefined()
    expect(String(employeeCall?.[0])).toBe(`${API_BASE_URL}/api/employees`)
    expect(employeeCall?.[1].method).toBe("POST")
    expect(employeeCall?.[1].body).toBeInstanceOf(FormData)

    const employeeFormData = employeeCall?.[1].body as FormData
    expect(employeeFormData.get("employeeNumber")).toBe("EMP-001")
    expect(employeeFormData.get("firstName")).toBe("Ada")
    expect(employeeFormData.get("lastName")).toBe("Lovelace")
    expect(employeeFormData.get("departmentId")).toBe("dept-1")
    expect(employeeFormData.get("positionId")).toBeNull()
    expect(employeeFormData.get("profilePicture")).toBeNull()
    expect(employeeFormData.get("signatureImage")).toBeNull()

    await updateEmployeeStatus("employee-1", true)

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/employees/employee-1/status`,
      method: "PATCH",
      body: { isActive: true },
    })

    await updatePositionStatus("position-1", false)

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/positions/position-1/status`,
      method: "PATCH",
      body: { isActive: false },
    })

    await createRole({ name: "Approver", description: null })

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/identity/roles`,
      method: "POST",
      body: { name: "Approver", description: null },
    })

    await createPermission({
      code: "reports.rsmi.read",
      name: "Read RSMI reports",
      description: null,
    })

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/identity/permissions`,
      method: "POST",
      body: {
        code: "reports.rsmi.read",
        name: "Read RSMI reports",
        description: null,
      },
    })
  })

  it("uses the employee export, template, and import contracts", async () => {
    await exportEmployees()

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/employees/export`,
      method: "GET",
      body: undefined,
    })

    await downloadEmployeeImportTemplate()

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/employees/import-template`,
      method: "GET",
      body: undefined,
    })

    const file = new File(["xlsx"], "employees.xlsx", {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    })

    await importEmployees(file)

    const call = fetchMock.mock.calls.at(-1) as
      | [RequestInfo | URL, RequestInit]
      | undefined

    expect(call).toBeDefined()
    expect(String(call?.[0])).toBe(`${API_BASE_URL}/api/employees/import`)
    expect(call?.[1].method).toBe("POST")
    expect(call?.[1].body).toBeInstanceOf(FormData)

    const formData = call?.[1].body as FormData
    const uploadedFile = formData.get("file")

    expect(uploadedFile).toBeInstanceOf(File)
    expect((uploadedFile as File).name).toBe("employees.xlsx")
  })

  it("sends employee images and removal flags as multipart form data", async () => {
    const profilePicture = new File(["png"], "profile.png", {
      type: "image/png",
    })
    const signatureImage = new File(["jpeg"], "signature.jpg", {
      type: "image/jpeg",
    })

    await updateEmployee(
      "employee-1",
      {
        firstName: "Ada",
        lastName: "Lovelace",
        departmentId: "dept-1",
        positionId: null,
        middleName: null,
        workEmail: null,
        contactNumber: null,
      },
      {
        profilePicture,
        signatureImage,
        removeProfilePicture: true,
        removeSignatureImage: true,
      },
    )

    const call = fetchMock.mock.calls.at(-1) as
      | [RequestInfo | URL, RequestInit]
      | undefined

    expect(call).toBeDefined()
    expect(String(call?.[0])).toBe(`${API_BASE_URL}/api/employees/employee-1`)
    expect(call?.[1].method).toBe("PUT")
    expect(call?.[1].body).toBeInstanceOf(FormData)

    const formData = call?.[1].body as FormData
    expect(formData.get("employeeNumber")).toBeNull()
    expect(formData.get("profilePicture")).toBeInstanceOf(File)
    expect((formData.get("profilePicture") as File).name).toBe("profile.png")
    expect(formData.get("signatureImage")).toBeInstanceOf(File)
    expect((formData.get("signatureImage") as File).name).toBe(
      "signature.jpg",
    )
    expect(formData.get("removeProfilePicture")).toBe("true")
    expect(formData.get("removeSignatureImage")).toBe("true")
  })

  it("passes employee table filters to the export contract", async () => {
    await exportEmployees({
      search: " jane ",
      status: "active",
      departmentId: "dept-1",
    })

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/employees/export?search=jane&status=active&departmentId=dept-1`,
      method: "GET",
      body: undefined,
    })
  })

  it("uses the resource, status, and UTC date when the export header is unavailable", async () => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date("2026-12-22T12:00:00Z"))

    try {
      expect((await exportEmployees()).fileName).toBe("employees-all-12-22-2026.xlsx")
      expect((await exportEmployees({ status: "inactive" })).fileName)
        .toBe("employees-inactive-12-22-2026.xlsx")
      expect((await exportDirectory("groups", { search: "admin", status: "active" })).fileName)
        .toBe("groups-active-12-22-2026.xlsx")
      expect((await exportDirectory("departments", { search: "", status: "inactive" })).fileName)
        .toBe("departments-inactive-12-22-2026.xlsx")
      expect((await exportDirectory("positions", { search: "", status: "all" })).fileName)
        .toBe("positions-all-12-22-2026.xlsx")
    } finally {
      vi.useRealTimers()
    }
  })
})
