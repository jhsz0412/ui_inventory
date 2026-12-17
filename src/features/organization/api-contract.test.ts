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

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/employees`,
      method: "POST",
      body: {
        employeeNumber: "EMP-001",
        firstName: "Ada",
        lastName: "Lovelace",
        departmentId: "dept-1",
        positionId: null,
        middleName: null,
        workEmail: null,
        contactNumber: null,
      },
    })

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
})
