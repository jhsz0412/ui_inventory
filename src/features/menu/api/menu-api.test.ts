import { beforeEach, describe, expect, it, vi } from "vitest"

import {
  assignMenuToGroup,
  createMenuItem,
  deactivateMenuItem,
  getAssignedMenuItems,
  getMenuCatalog,
  getMenuGroups,
  getMenuItemById,
  getMenuItems,
  removeMenuFromGroup,
  updateMenuItem,
  type CreateMenuItemRequest,
  type UpdateMenuItemRequest,
} from "@/features/menu/api/menu-api"
import { exportMenuWorkbook, importMenuWorkbook } from "@/features/menu/api/menu-spreadsheet-api"

const API_BASE_URL = "http://localhost:5067"
const fetchMock = vi.fn<typeof fetch>()

function makeResponse(body: unknown = [], status = 200): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: new Headers(),
    blob: async () => new Blob([]),
    text: async () => (body === undefined ? "" : JSON.stringify(body)),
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

describe("menu API contract", () => {
  it("exports the filtered menu catalog and uploads its template as multipart data", async () => {
    await exportMenuWorkbook(" inventory ", "active")
    expect(lastRequest().url).toBe(
      `${API_BASE_URL}/api/menu-items/export?search=inventory&status=active`,
    )

    const file = new File(["menus"], "menu-items.xlsx")
    await importMenuWorkbook(file)
    const [url, request] = fetchMock.mock.calls.at(-1)!
    expect(url).toBe(`${API_BASE_URL}/api/menu-items/import`)
    expect(request?.method).toBe("POST")
    expect((request?.body as FormData).get("file")).toBe(file)
  })

  it("loads the employee-visible menus from /api/menu-items", async () => {
    await getMenuItems()

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/menu-items`,
      method: "GET",
      body: undefined,
    })
  })

  it("loads the administrative catalog from /api/menu-items/catalog", async () => {
    await getMenuCatalog()

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/menu-items/catalog`,
      method: "GET",
      body: undefined,
    })
  })

  it("loads one menu item by identifier", async () => {
    await getMenuItemById("menu-1")

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/menu-items/menu-1`,
      method: "GET",
      body: undefined,
    })
  })

  it("creates a menu item with the documented payload", async () => {
    const request: CreateMenuItemRequest = {
      name: "InventoryItems",
      label: "Items",
      groupId: "group-1",
      route: "/inventory/items",
      icon: "package",
      parentMenuItemId: "parent-1",
      sortOrder: 1,
    }

    await createMenuItem(request)

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/menu-items`,
      method: "POST",
      body: request,
    })
  })

  it("updates a menu item with the documented payload", async () => {
    const request: UpdateMenuItemRequest = {
      name: "InventoryItems",
      label: "Items",
      route: "/inventory/items",
      icon: "package",
      parentMenuItemId: "parent-1",
      sortOrder: 1,
      isActive: true,
    }

    await updateMenuItem("menu-1", request)

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/menu-items/menu-1`,
      method: "PUT",
      body: request,
    })
  })

  it("deactivates a menu item with DELETE", async () => {
    fetchMock.mockResolvedValueOnce(makeResponse(undefined, 204))

    await deactivateMenuItem("menu-1")

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/menu-items/menu-1`,
      method: "DELETE",
      body: undefined,
    })
  })

  it("loads and mutates group assignments with the documented routes", async () => {
    await getAssignedMenuItems("group-1")

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/menu-items/groups/group-1`,
      method: "GET",
      body: undefined,
    })

    fetchMock.mockResolvedValueOnce(makeResponse(undefined, 204))
    await assignMenuToGroup("group-1", "menu-1")

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/menu-items/groups/group-1/menu-1`,
      method: "POST",
      body: undefined,
    })

    fetchMock.mockResolvedValueOnce(makeResponse(undefined, 204))
    await removeMenuFromGroup("group-1", "menu-1")

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/menu-items/groups/group-1/menu-1`,
      method: "DELETE",
      body: undefined,
    })
  })

  it("reuses the Organization groups endpoint for group selection", async () => {
    await getMenuGroups()

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/groups`,
      method: "GET",
      body: undefined,
    })
  })
})
