import { apiRequest } from "@/services/api-client"
import type {
  ChangePasswordRequest,
  CurrentUserResponse,
  LoginRequest,
  LoginResponse,
  LogoutResponse,
} from "@/features/auth/types/auth"

let loginInFlight: Promise<LoginResponse> | null = null
let sessionOperations: Promise<unknown> = Promise.resolve()

export function withBrowserSessionLock<T>(operation: () => Promise<T>): Promise<T> {
  const result = sessionOperations.then(() =>
    navigator.locks
      ? navigator.locks.request("inventory.auth.session", operation)
      : operation(),
  )
  sessionOperations = result.catch(() => undefined)
  return result
}

function browserSessionHeaders(sessionId?: string): HeadersInit {
  return {
    "X-Inventory-Session": "1",
    ...(sessionId && { "X-Inventory-Session-Id": sessionId }),
  }
}

export function login(request: LoginRequest) {
  // Duplicate submissions share one request instead of issuing parallel logins.
  if (loginInFlight) return loginInFlight

  const requestPromise = apiRequest<LoginResponse>("/api/identity/login", {
    method: "POST",
    body: request,
    // Never attach a stale bearer token and never treat invalid credentials
    // as an expired session: a 401 here belongs to the login form.
    token: null,
    credentials: "include",
    headers: browserSessionHeaders(),
    suppressUnauthorizedEvent: true,
  })

  loginInFlight = requestPromise.finally(() => {
    loginInFlight = null
  })

  return loginInFlight
}

export function getCurrentUser(accessToken: string) {
  return apiRequest<CurrentUserResponse>("/api/identity/me", {
    token: accessToken,
  })
}

export function refreshSession(sessionId: string) {
  return apiRequest<LoginResponse>("/api/identity/refresh", {
    method: "POST",
    token: null,
    credentials: "include",
    headers: browserSessionHeaders(sessionId),
    suppressUnauthorizedEvent: true,
  })
}

export function recordSessionActivity(accessToken: string) {
  return apiRequest<{ idleExpiresAtUtc: string }>("/api/identity/session/activity", {
    method: "POST",
    token: accessToken,
    suppressUnauthorizedEvent: true,
  })
}

export function logout(sessionId?: string, accessToken?: string) {
  return apiRequest<LogoutResponse>("/api/identity/logout", {
    method: "POST",
    token: accessToken ?? null,
    credentials: "include",
    headers: browserSessionHeaders(sessionId),
    suppressUnauthorizedEvent: true,
  })
}

export function changePassword(request: ChangePasswordRequest) {
  return apiRequest<void>("/api/identity/me/change-password", {
    method: "POST",
    body: request,
  })
}
