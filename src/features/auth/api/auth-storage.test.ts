import { beforeEach, describe, expect, it } from "vitest"
import {
  applyAuthUserToSession,
  clearAuthSessionForToken,
  readAuthSession,
  saveAuthSession,
} from "./auth-storage"
import type { LoginResponse } from "../types/auth"

const STORAGE_KEY = "inventory.auth.session"

function makeSession(overrides: Partial<LoginResponse> = {}): LoginResponse {
  return {
    id: "user-1",
    employeeId: "employee-1",
    userName: "admin",
    email: "admin@example.com",
    accessToken: "token-1",
    tokenType: "Bearer",
    expiresAtUtc: new Date(Date.now() + 15 * 60_000).toISOString(),
    ...overrides,
  }
}

describe("auth-storage", () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it("returns null when no session is stored", () => {
    expect(readAuthSession()).toBeNull()
  })

  it("returns a valid stored session", () => {
    const session = makeSession()
    saveAuthSession(session)

    expect(readAuthSession()).toEqual(session)
  })

  it("clears and returns null when the stored session is expired", () => {
    saveAuthSession(
      makeSession({
        expiresAtUtc: new Date(Date.now() - 60_000).toISOString(),
      }),
    )

    expect(readAuthSession()).toBeNull()
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it("clears invalid JSON instead of throwing", () => {
    sessionStorage.setItem(STORAGE_KEY, "{not-json")

    expect(readAuthSession()).toBeNull()
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it("clears a session that is missing the access token", () => {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...makeSession(), accessToken: "" }),
    )

    expect(readAuthSession()).toBeNull()
    expect(sessionStorage.getItem(STORAGE_KEY)).toBeNull()
  })

  it("refreshes identity fields while keeping the token and expiry", () => {
    const session = makeSession()

    const updated = applyAuthUserToSession(session, {
      id: "user-1",
      employeeId: "employee-1",
      userName: "renamed",
      email: "renamed@example.com",
    })

    expect(updated.userName).toBe("renamed")
    expect(updated.email).toBe("renamed@example.com")
    expect(updated.accessToken).toBe(session.accessToken)
    expect(updated.expiresAtUtc).toBe(session.expiresAtUtc)
  })

  it("keeps the stored values when the backend returns empty fields", () => {
    const session = makeSession()

    const updated = applyAuthUserToSession(session, {
      id: "",
      employeeId: "",
      userName: "",
      email: "",
    })

    expect(updated).toEqual(session)
  })

  it("clears the session only when the token matches", () => {
    saveAuthSession(makeSession({ accessToken: "current-token" }))

    clearAuthSessionForToken("another-token")
    expect(readAuthSession()?.accessToken).toBe("current-token")

    clearAuthSessionForToken("current-token")
    expect(readAuthSession()).toBeNull()
  })
})
