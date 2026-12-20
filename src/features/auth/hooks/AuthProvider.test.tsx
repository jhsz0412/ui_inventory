import { beforeEach, describe, expect, it, vi } from "vitest"
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { useState } from "react"
import AuthProvider from "@/features/auth/hooks/AuthProvider"
import { useAuth } from "@/features/auth/hooks/use-auth"
import { BROWSER_SESSION_KEY, readAuthSession } from "@/features/auth/api/auth-storage"
import { ApiError } from "@/services/api-error"
import { apiRequest } from "@/services/api-client"
import type { LoginResponse } from "@/features/auth/types/auth"

const STORAGE_KEY = "inventory.auth.session"
const fetchMock = vi.fn<typeof fetch>()

let tokenCounter = 0

function uniqueToken() {
  tokenCounter += 1
  return `provider-token-${tokenCounter}`
}

function makeResponse(body: unknown, status = 200): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => (body === undefined ? "" : JSON.stringify(body)),
  } as Response
}

function makeSession(overrides: Partial<LoginResponse> = {}): LoginResponse {
  return {
    id: "user-1",
    employeeId: "employee-1",
    userName: "admin",
    email: "admin@example.com",
    accessToken: uniqueToken(),
    tokenType: "Bearer",
    expiresAtUtc: new Date(Date.now() + 15 * 60_000).toISOString(),
    ...overrides,
  }
}

function storeSession(session: LoginResponse) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
}

function makeRenewableSession(overrides: Partial<LoginResponse> = {}): LoginResponse {
  return makeSession({
    sessionId: "session-1",
    idleExpiresAtUtc: new Date(Date.now() + 30 * 60_000).toISOString(),
    sessionExpiresAtUtc: new Date(Date.now() + 8 * 60 * 60_000).toISOString(),
    ...overrides,
  })
}

function AuthProbe() {
  const { isAuthenticated, isInitializing, user, login, logout } = useAuth()
  const [error, setError] = useState("")

  return (
    <div>
      <p data-testid="state">
        {isInitializing
          ? "initializing"
          : isAuthenticated
            ? "authenticated"
            : "unauthenticated"}
      </p>
      <p data-testid="user">{user?.userName ?? ""}</p>
      <p data-testid="error">{error}</p>
      <button
        type="button"
        onClick={() => {
          login({ userNameOrEmail: "admin", password: "Secret123!" }).catch(
            (caught: unknown) => {
              setError(
                caught instanceof ApiError ? caught.message : "unknown error",
              )
            },
          )
        }}
      >
        Login
      </button>
      <button
        type="button"
        onClick={() => {
          void logout()
        }}
      >
        Logout
      </button>
    </div>
  )
}

function renderAuth() {
  return render(
    <AuthProvider>
      <AuthProbe />
    </AuthProvider>,
  )
}

beforeEach(() => {
  sessionStorage.clear()
  localStorage.clear()
  fetchMock.mockReset()
  vi.stubGlobal("fetch", fetchMock)
})

describe("AuthProvider session lifecycle", () => {
  it("renews automatically before access expires and keeps the user signed in", async () => {
    vi.useFakeTimers()
    const initial = makeRenewableSession()
    const next = makeRenewableSession({
      expiresAtUtc: new Date(Date.now() + 29 * 60_000).toISOString(),
      idleExpiresAtUtc: initial.idleExpiresAtUtc,
    })
    fetchMock.mockResolvedValueOnce(makeResponse(initial))
      .mockResolvedValueOnce(makeResponse(next))

    try {
      renderAuth()
      await act(async () => { fireEvent.click(screen.getByText("Login")) })
      await act(async () => { await vi.advanceTimersByTimeAsync(14 * 60_000 + 30_000) })

      const [url, init] = fetchMock.mock.calls[1]
      expect(url).toMatch(/\/api\/identity\/refresh$/)
      expect(init?.credentials).toBe("include")
      expect(new Headers(init?.headers).get("X-Inventory-Session-Id")).toBe(initial.sessionId)
      expect(new Headers(init?.headers).has("Authorization")).toBe(false)
      expect(screen.getByTestId("state").textContent).toBe("authenticated")
      expect(readAuthSession()?.accessToken).toBe(next.accessToken)
      expect(readAuthSession()?.idleExpiresAtUtc).toBe(initial.idleExpiresAtUtc)
      expect(fetchMock).toHaveBeenCalledTimes(2)
    } finally {
      vi.useRealTimers()
    }
  })

  it("shares one refresh across requests after the access token expires", async () => {
    vi.useFakeTimers()
    const initial = makeRenewableSession()
    const next = makeRenewableSession({
      expiresAtUtc: new Date(Date.now() + 29 * 60_000).toISOString(),
    })
    fetchMock.mockResolvedValueOnce(makeResponse(initial))
      .mockResolvedValueOnce(makeResponse(next))
      .mockResolvedValue(makeResponse({ ok: true }))

    try {
      renderAuth()
      await act(async () => { fireEvent.click(screen.getByText("Login")) })
      vi.setSystemTime(Date.now() + 15 * 60_000 + 100)
      await act(async () => {
        await Promise.all([apiRequest("/api/first"), apiRequest("/api/second")])
      })

      expect(fetchMock.mock.calls.map(([url]) => String(url).split("/").at(-1))).toEqual(
        ["login", "refresh", "first", "second"],
      )
      for (const [, init] of fetchMock.mock.calls.slice(-2)) {
        expect(new Headers(init?.headers).get("Authorization")).toBe(`Bearer ${next.accessToken}`)
      }
    } finally {
      vi.useRealTimers()
    }
  })

  it("reports user input as activity and closes the session when renewal is rejected", async () => {
    vi.useFakeTimers()
    const expiresSoon = new Date(Date.now() + 60_000).toISOString()
    const initial = makeRenewableSession({ expiresAtUtc: expiresSoon, idleExpiresAtUtc: expiresSoon })
    const updatedDeadline = new Date(Date.now() + 30 * 60_000).toISOString()
    fetchMock.mockResolvedValueOnce(makeResponse(initial))
      .mockResolvedValueOnce(makeResponse({ idleExpiresAtUtc: updatedDeadline }))
      .mockResolvedValueOnce(makeResponse({ message: "Session ended" }, 401))

    try {
      renderAuth()
      await act(async () => { fireEvent.click(screen.getByText("Login")) })
      await act(async () => { fireEvent.keyDown(window, { key: "Tab" }) })

      expect(String(fetchMock.mock.calls[1][0])).toMatch(/\/api\/identity\/session\/activity$/)
      expect(readAuthSession()?.idleExpiresAtUtc).toBe(updatedDeadline)

      await act(async () => { await vi.advanceTimersByTimeAsync(30_000) })
      expect(screen.getByTestId("state").textContent).toBe("unauthenticated")
      expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
      expect(localStorage.getItem(BROWSER_SESSION_KEY)).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it("finishes unauthenticated without calling the backend when nothing is stored", async () => {
    renderAuth()

    await waitFor(() => {
      expect(screen.getByTestId("state").textContent).toBe("unauthenticated")
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("validates a stored session and refreshes the user from /me", async () => {
    const session = makeSession()
    storeSession(session)

    fetchMock.mockResolvedValue(
      makeResponse({
        id: "user-1",
        employeeId: "employee-1",
        userName: "refreshed-user",
        email: "refreshed@example.com",
      }),
    )

    renderAuth()

    expect(screen.getByTestId("state").textContent).toBe("initializing")

    await waitFor(() => {
      expect(screen.getByTestId("state").textContent).toBe("authenticated")
    })

    expect(screen.getByTestId("user").textContent).toBe("refreshed-user")
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(readAuthSession()?.userName).toBe("refreshed-user")
    expect(readAuthSession()?.accessToken).toBe(session.accessToken)
  })

  it("discards an expired stored session without calling /me", async () => {
    storeSession(
      makeSession({
        expiresAtUtc: new Date(Date.now() - 60_000).toISOString(),
      }),
    )

    renderAuth()

    await waitFor(() => {
      expect(screen.getByTestId("state").textContent).toBe("unauthenticated")
    })
    expect(fetchMock).not.toHaveBeenCalled()
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it("clears the session when /me returns 401", async () => {
    storeSession(makeSession())
    fetchMock.mockResolvedValue(
      makeResponse({ message: "Unauthorized" }, 401),
    )

    renderAuth()

    await waitFor(() => {
      expect(screen.getByTestId("state").textContent).toBe("unauthenticated")
    })
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it("keeps the stored session when /me fails with a network error", async () => {
    const session = makeSession()
    storeSession(session)
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"))

    renderAuth()

    await waitFor(() => {
      expect(screen.getByTestId("state").textContent).toBe("authenticated")
    })
    expect(screen.getByTestId("user").textContent).toBe(session.userName)
    expect(sessionStorage.getItem(STORAGE_KEY)).not.toBeNull()
  })

  it("keeps the stored session when /me fails with a server error", async () => {
    storeSession(makeSession())
    fetchMock.mockResolvedValue(makeResponse({ message: "boom" }, 500))

    renderAuth()

    await waitFor(() => {
      expect(screen.getByTestId("state").textContent).toBe("authenticated")
    })
    expect(sessionStorage.getItem(STORAGE_KEY)).not.toBeNull()
  })

  it("keeps the stored session when /me returns 403", async () => {
    storeSession(makeSession())
    fetchMock.mockResolvedValue(
      makeResponse({ message: "Forbidden" }, 403),
    )

    renderAuth()

    await waitFor(() => {
      expect(screen.getByTestId("state").textContent).toBe("authenticated")
    })
    expect(sessionStorage.getItem(STORAGE_KEY)).not.toBeNull()
  })

  it("stores the session after a successful login", async () => {
    const session = makeSession({ userName: "admin" })
    fetchMock.mockResolvedValue(makeResponse(session))

    renderAuth()

    fireEvent.click(screen.getByRole("button", { name: "Login" }))

    await waitFor(() => {
      expect(screen.getByTestId("state").textContent).toBe("authenticated")
    })

    const [url, init] = fetchMock.mock.calls[0]

    expect(String(url)).toMatch(/\/api\/identity\/login$/)
    expect(init?.method).toBe("POST")
    expect(init?.body).toBe(
      JSON.stringify({ userNameOrEmail: "admin", password: "Secret123!" }),
    )
    expect(readAuthSession()?.accessToken).toBe(session.accessToken)
  })

  it("surfaces invalid credentials and stores nothing", async () => {
    fetchMock.mockResolvedValue(
      makeResponse({ message: "Invalid username/email or password." }, 401),
    )

    renderAuth()

    fireEvent.click(screen.getByRole("button", { name: "Login" }))

    await waitFor(() => {
      expect(screen.getByTestId("error").textContent).toBe(
        "Invalid username/email or password.",
      )
    })
    expect(screen.getByTestId("state").textContent).toBe("unauthenticated")
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it("clears the session when the stored token expires while the app is open", async () => {
    storeSession(
      makeSession({
        expiresAtUtc: new Date(Date.now() + 400).toISOString(),
      }),
    )

    fetchMock.mockResolvedValue(
      makeResponse({
        id: "user-1",
        employeeId: "employee-1",
        userName: "admin",
        email: "admin@example.com",
      }),
    )

    renderAuth()

    await waitFor(() => {
      expect(screen.getByTestId("state").textContent).toBe("authenticated")
    })

    await waitFor(
      () => {
        expect(screen.getByTestId("state").textContent).toBe("unauthenticated")
      },
      { timeout: 3000 },
    )
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it("clears the local session on logout even when the API is unreachable", async () => {
    storeSession(makeSession())
    fetchMock.mockImplementation(async (input) => {
      const url = String(input)

      if (url.endsWith("/api/identity/me")) {
        return makeResponse({
          id: "user-1",
          employeeId: "employee-1",
          userName: "admin",
          email: "admin@example.com",
        })
      }

      if (url.endsWith("/api/identity/logout")) {
        throw new TypeError("Failed to fetch")
      }

      throw new Error(`Unexpected request: ${url}`)
    })

    renderAuth()

    await waitFor(() => {
      expect(screen.getByTestId("state").textContent).toBe("authenticated")
    })

    fireEvent.click(screen.getByRole("button", { name: "Logout" }))

    await waitFor(() => {
      expect(screen.getByTestId("state").textContent).toBe("unauthenticated")
    })
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })
})
