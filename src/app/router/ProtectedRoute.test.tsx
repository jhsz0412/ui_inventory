import { act } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen, waitFor } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import AuthProvider from "@/features/auth/hooks/AuthProvider"
import ProtectedRoute from "@/app/router/ProtectedRoute"
import type { LoginResponse } from "@/features/auth/types/auth"

const STORAGE_KEY = "inventory.auth.session"
const fetchMock = vi.fn<typeof fetch>()

let tokenCounter = 0

function makeResponse(body: unknown, status = 200): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => (body === undefined ? "" : JSON.stringify(body)),
  } as Response
}

function storeSession() {
  tokenCounter += 1

  const session: LoginResponse = {
    id: "user-1",
    employeeId: "employee-1",
    userName: "admin",
    email: "admin@example.com",
    accessToken: `protected-token-${tokenCounter}`,
    tokenType: "Bearer",
    expiresAtUtc: new Date(Date.now() + 15 * 60_000).toISOString(),
  }

  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session))
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise
  })

  return { promise, resolve }
}

function renderApp(initialPath: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<p>dashboard page</p>} />
          </Route>
          <Route path="/login" element={<p>login page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

beforeEach(() => {
  sessionStorage.clear()
  fetchMock.mockReset()
  vi.stubGlobal("fetch", fetchMock)
})

describe("ProtectedRoute", () => {
  it("waits for authentication initialization before rendering protected content", async () => {
    storeSession()

    const meResponse = deferred<Response>()
    fetchMock.mockReturnValue(meResponse.promise)

    renderApp("/dashboard")

    expect(screen.getByText("Checking your session...")).toBeTruthy()
    expect(screen.queryByText("dashboard page")).toBeNull()
    expect(screen.queryByText("login page")).toBeNull()

    await act(async () => {
      meResponse.resolve(
        makeResponse({
          id: "user-1",
          employeeId: "employee-1",
          userName: "admin",
          email: "admin@example.com",
        }),
      )
    })

    await waitFor(() => {
      expect(screen.getByText("dashboard page")).toBeTruthy()
    })
  })

  it("redirects to login once initialization proves there is no session", async () => {
    renderApp("/dashboard")

    await waitFor(() => {
      expect(screen.getByText("login page")).toBeTruthy()
    })
    expect(screen.queryByText("Checking your session...")).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("renders protected content when the stored session is validated", async () => {
    storeSession()
    fetchMock.mockResolvedValue(
      makeResponse({
        id: "user-1",
        employeeId: "employee-1",
        userName: "admin",
        email: "admin@example.com",
      }),
    )

    renderApp("/dashboard")

    await waitFor(() => {
      expect(screen.getByText("dashboard page")).toBeTruthy()
    })
  })
})
