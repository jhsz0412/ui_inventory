import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { apiDownload, apiRequest } from "./api-client"
import { ApiError } from "./api-error"
import { subscribeToUnauthorized } from "@/features/auth/api/auth-events"
import type { LoginResponse } from "@/features/auth/types/auth"

const STORAGE_KEY = "inventory.auth.session"
const fetchMock = vi.fn<typeof fetch>()

let tokenCounter = 0
const unsubscribeCallbacks: Array<() => void> = []

function uniqueToken() {
  tokenCounter += 1
  return `test-token-${tokenCounter}`
}

function makeResponse(body: unknown, status = 200): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => (body === undefined ? "" : JSON.stringify(body)),
  } as Response
}

function storeSession(accessToken: string) {
  const session: LoginResponse = {
    id: "user-1",
    employeeId: "employee-1",
    userName: "admin",
    email: "admin@example.com",
    accessToken,
    tokenType: "Bearer",
    expiresAtUtc: new Date(Date.now() + 15 * 60_000).toISOString(),
  }

  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
}

function subscribe() {
  const listener = vi.fn()
  const unsubscribe = subscribeToUnauthorized(listener)
  unsubscribeCallbacks.push(unsubscribe)

  return listener
}

beforeEach(() => {
  sessionStorage.clear()
  fetchMock.mockReset()
  vi.stubGlobal("fetch", fetchMock)
})

afterEach(() => {
  while (unsubscribeCallbacks.length > 0) {
    unsubscribeCallbacks.pop()?.()
  }

  vi.unstubAllGlobals()
})

describe("apiRequest", () => {
  it("attaches the stored bearer token", async () => {
    const token = uniqueToken()
    storeSession(token)
    fetchMock.mockResolvedValue(makeResponse({ ok: true }))

    await apiRequest("/api/test")

    const [, init] = fetchMock.mock.calls[0]
    const headers = init?.headers as Headers

    expect(headers.get("Authorization")).toBe(`Bearer ${token}`)
  })

  it("clears the session and notifies the auth layer on 401", async () => {
    const token = uniqueToken()
    storeSession(token)
    const listener = subscribe()
    fetchMock.mockResolvedValue(
      makeResponse({ message: "Unauthorized" }, 401),
    )

    await expect(apiRequest("/api/test")).rejects.toBeInstanceOf(ApiError)

    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
    expect(listener).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledWith(token)
  })

  it("reports a revoked token only once for repeated 401 responses", async () => {
    const token = uniqueToken()
    storeSession(token)
    const listener = subscribe()
    fetchMock.mockResolvedValue(
      makeResponse({ message: "Unauthorized" }, 401),
    )

    await expect(apiRequest("/api/one")).rejects.toBeInstanceOf(ApiError)
    await expect(apiRequest("/api/two")).rejects.toBeInstanceOf(ApiError)

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it("does not clear the session for 403 Forbidden", async () => {
    const token = uniqueToken()
    storeSession(token)
    const listener = subscribe()
    fetchMock.mockResolvedValue(
      makeResponse({ message: "Forbidden" }, 403),
    )

    await expect(apiRequest("/api/test")).rejects.toMatchObject({
      status: 403,
    })

    expect(sessionStorage.getItem(STORAGE_KEY)).not.toBeNull()
    expect(listener).not.toHaveBeenCalled()
  })

  it("does not clear the session on a 500 response", async () => {
    const token = uniqueToken()
    storeSession(token)
    const listener = subscribe()
    fetchMock.mockResolvedValue(
      makeResponse({ message: "Server error" }, 500),
    )

    await expect(apiRequest("/api/test")).rejects.toMatchObject({
      status: 500,
    })

    expect(sessionStorage.getItem(STORAGE_KEY)).not.toBeNull()
    expect(listener).not.toHaveBeenCalled()
  })

  it("does not clear the session on a network failure", async () => {
    const token = uniqueToken()
    storeSession(token)
    const listener = subscribe()
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"))

    await expect(apiRequest("/api/test")).rejects.toMatchObject({
      status: 0,
    })

    expect(sessionStorage.getItem(STORAGE_KEY)).not.toBeNull()
    expect(listener).not.toHaveBeenCalled()
  })

  it("does not treat a login-style 401 as an expired session", async () => {
    const token = uniqueToken()
    storeSession(token)
    const listener = subscribe()
    fetchMock.mockResolvedValue(
      makeResponse({ message: "Invalid username/email or password." }, 401),
    )

    await expect(
      apiRequest("/api/identity/login", {
        method: "POST",
        body: { userNameOrEmail: "admin", password: "wrong" },
        token: null,
        suppressUnauthorizedEvent: true,
      }),
    ).rejects.toMatchObject({
      status: 401,
      message: "Invalid username/email or password.",
    })

    expect(sessionStorage.getItem(STORAGE_KEY)).not.toBeNull()
    expect(listener).not.toHaveBeenCalled()
  })

  it("returns undefined for 204 responses", async () => {
    fetchMock.mockResolvedValue(makeResponse(undefined, 204))

    await expect(apiRequest("/api/test")).resolves.toBeUndefined()
  })

  it("sends FormData bodies without JSON encoding", async () => {
    fetchMock.mockResolvedValue(makeResponse({ ok: true }))
    const formData = new FormData()
    formData.append(
      "file",
      new File(["xlsx"], "employees.xlsx", {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
    )

    await apiRequest("/api/employees/import", {
      method: "POST",
      body: formData,
    })

    const [, init] = fetchMock.mock.calls[0]
    const headers = init?.headers as Headers

    expect(headers.get("Content-Type")).toBeNull()
    expect(init?.body).toBe(formData)
  })
})

describe("apiDownload", () => {
  it("downloads a file and reads its name from Content-Disposition", async () => {
    const blob = new Blob(["xlsx"])
    fetchMock.mockResolvedValue({
      status: 200,
      ok: true,
      headers: new Headers({
        "Content-Disposition": 'attachment; filename="employees-20261217.xlsx"',
      }),
      blob: async () => blob,
      text: async () => "",
    } as unknown as Response)

    const result = await apiDownload("/api/employees/export")

    expect(result.blob).toBe(blob)
    expect(result.fileName).toBe("employees-20261217.xlsx")
  })

  it("uses the API error message when a download fails", async () => {
    const token = uniqueToken()
    storeSession(token)
    fetchMock.mockResolvedValue(
      makeResponse({ message: "Forbidden" }, 403),
    )

    await expect(
      apiDownload("/api/employees/export"),
    ).rejects.toMatchObject({
      status: 403,
      message: "Forbidden",
    })

    expect(sessionStorage.getItem(STORAGE_KEY)).not.toBeNull()
  })
})
