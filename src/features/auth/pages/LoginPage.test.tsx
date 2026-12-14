import { beforeEach, describe, expect, it, vi } from "vitest"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import AuthProvider from "@/features/auth/hooks/AuthProvider"
import LoginPage from "@/features/auth/pages/LoginPage"
import type { LoginResponse } from "@/features/auth/types/auth"

const fetchMock = vi.fn<typeof fetch>()

function makeResponse(body: unknown, status = 200): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    text: async () => (body === undefined ? "" : JSON.stringify(body)),
  } as Response
}

function makeSession(): LoginResponse {
  return {
    id: "user-1",
    employeeId: "employee-1",
    userName: "admin",
    email: "admin@example.com",
    accessToken: "login-page-token",
    tokenType: "Bearer",
    expiresAtUtc: new Date(Date.now() + 15 * 60_000).toISOString(),
  }
}

function renderLogin() {
  return render(
    <AuthProvider>
      <MemoryRouter
        initialEntries={[
          {
            pathname: "/login",
            state: { from: { pathname: "/inventory/items", search: "", hash: "" } },
          },
        ]}
      >
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/inventory/items" element={<p>items page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

function fillCredentials() {
  fireEvent.change(screen.getByLabelText("Username or email"), {
    target: { value: "admin" },
  })
  fireEvent.change(screen.getByLabelText("Password"), {
    target: { value: "Secret123!" },
  })
}

beforeEach(() => {
  sessionStorage.clear()
  fetchMock.mockReset()
  vi.stubGlobal("fetch", fetchMock)
})

describe("LoginPage", () => {
  it("validates the form before calling the backend", async () => {
    renderLogin()

    fireEvent.click(screen.getByRole("button", { name: "Sign in" }))

    await waitFor(() => {
      expect(
        screen.getByText("Username or email is required."),
      ).toBeTruthy()
    })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it("shows the backend message for invalid credentials", async () => {
    fetchMock.mockResolvedValue(
      makeResponse({ message: "Invalid username/email or password." }, 401),
    )

    renderLogin()
    fillCredentials()
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }))

    await waitFor(() => {
      expect(
        screen.getByText("Invalid username/email or password."),
      ).toBeTruthy()
    })
    expect(sessionStorage.getItem("inventory.auth.session")).toBeNull()
  })

  it("shows a connection error when the API is unreachable", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"))

    renderLogin()
    fillCredentials()
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }))

    await waitFor(() => {
      expect(
        screen.getByText(
          "Unable to reach the server. Check your connection and try again.",
        ),
      ).toBeTruthy()
    })
  })

  it("redirects to the originally requested route after login", async () => {
    fetchMock.mockResolvedValue(makeResponse(makeSession()))

    renderLogin()
    fillCredentials()
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }))

    await waitFor(() => {
      expect(screen.getByText("items page")).toBeTruthy()
    })
  })
})
