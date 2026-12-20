import type { AuthUser, LoginResponse } from "@/features/auth/types/auth"

const AUTH_STORAGE_KEY = "inventory.auth.session"
export const BROWSER_SESSION_KEY = "inventory.auth.browser-session"

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0
}

/**
 * Reads the stored session and discards it when it is malformed or expired.
 * Returns `null` when there is no usable session.
 */
export function readAuthSession(allowExpired = false): LoginResponse | null {
  try {
    const stored = sessionStorage.getItem(AUTH_STORAGE_KEY)

    if (!stored) return null

    const session = JSON.parse(stored) as Partial<LoginResponse> | null

    if (
      !session ||
      !isNonEmptyString(session.accessToken) ||
      !isNonEmptyString(session.expiresAtUtc) ||
      !Number.isFinite(Date.parse(session.expiresAtUtc))
    ) {
      clearAuthSession()
      return null
    }

    if (Date.parse(session.expiresAtUtc) <= Date.now() && !(allowExpired && session.sessionId)) {
      // Keep the session identifier even after its bearer token expires.
      if (!session.sessionId) clearAuthSession()
      return null
    }

    return {
      id: typeof session.id === "string" ? session.id : "",
      employeeId:
        typeof session.employeeId === "string" ? session.employeeId : "",
      userName:
        typeof session.userName === "string" ? session.userName : "",
      email: typeof session.email === "string" ? session.email : "",
      accessToken: session.accessToken,
      tokenType: isNonEmptyString(session.tokenType)
        ? session.tokenType
        : "Bearer",
      expiresAtUtc: session.expiresAtUtc,
      ...(isNonEmptyString(session.sessionId) && {
        sessionId: session.sessionId,
        idleExpiresAtUtc: session.idleExpiresAtUtc,
        sessionExpiresAtUtc: session.sessionExpiresAtUtc,
      }),
    }
  } catch {
    clearAuthSession()
    return null
  }
}

export function readBrowserSessionId(): string | null {
  try {
    return localStorage.getItem(BROWSER_SESSION_KEY)
  } catch {
    return null
  }
}

export function saveBrowserSessionId(sessionId: string) {
  try {
    localStorage.setItem(BROWSER_SESSION_KEY, sessionId)
  } catch {
    // The current tab can still renew using its own session metadata.
  }
}

export function clearBrowserSessionId(sessionId: string) {
  try {
    if (readBrowserSessionId() === sessionId) {
      localStorage.removeItem(BROWSER_SESSION_KEY)
    }
  } catch {
    // The server still invalidates the cookie session on logout.
  }
}

export function saveAuthSession(session: LoginResponse) {
  try {
    sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Storage may be unavailable (private mode, quota). The in-memory
    // session still works for the current page.
  }
}

export function clearAuthSession() {
  try {
    sessionStorage.removeItem(AUTH_STORAGE_KEY)
  } catch {
    // Ignore storage failures while clearing.
  }
}

/**
 * Clears the stored session only when it still holds the given access token.
 * Prevents a late 401 for an old token from wiping a newer session.
 */
export function clearAuthSessionForToken(accessToken: string) {
  try {
    const stored = sessionStorage.getItem(AUTH_STORAGE_KEY)

    if (!stored) return

    const session = JSON.parse(stored) as Partial<LoginResponse> | null

    if (session?.accessToken === accessToken) {
      clearAuthSession()
    }
  } catch {
    clearAuthSession()
  }
}

/**
 * Returns a copy of the session with the identity fields refreshed from the
 * backend. Empty or missing values keep the previously stored value.
 */
export function applyAuthUserToSession(
  session: LoginResponse,
  user: Partial<AuthUser> | null | undefined,
): LoginResponse {
  if (!user) return session

  return {
    ...session,
    id: isNonEmptyString(user.id) ? user.id : session.id,
    employeeId: isNonEmptyString(user.employeeId)
      ? user.employeeId
      : session.employeeId,
    userName: isNonEmptyString(user.userName)
      ? user.userName
      : session.userName,
    email: isNonEmptyString(user.email) ? user.email : session.email,
  }
}
