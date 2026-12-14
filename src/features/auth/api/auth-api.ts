import { apiRequest } from "@/services/api-client"
import type {
  ChangePasswordRequest,
  CurrentUserResponse,
  LoginRequest,
  LoginResponse,
  LogoutResponse,
} from "@/features/auth/types/auth"

let loginInFlight: Promise<LoginResponse> | null = null

export function login(request: LoginRequest) {
  // Duplicate submissions share one request instead of issuing parallel logins.
  if (loginInFlight) return loginInFlight

  const requestPromise = apiRequest<LoginResponse>("/api/identity/login", {
    method: "POST",
    body: request,
    // Never attach a stale bearer token and never treat invalid credentials
    // as an expired session: a 401 here belongs to the login form.
    token: null,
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

export function logout() {
  return apiRequest<LogoutResponse>("/api/identity/logout", {
    method: "POST",
  })
}

export function changePassword(request: ChangePasswordRequest) {
  return apiRequest<void>("/api/identity/me/change-password", {
    method: "POST",
    body: request,
  })
}
