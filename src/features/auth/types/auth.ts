export type LoginRequest = {
  userNameOrEmail: string
  password: string
}

export type AuthUser = {
  id: string
  employeeId: string
  userName: string
  email: string
}

export type CurrentUserResponse = AuthUser

export type LoginResponse = AuthUser & {
  accessToken: string
  tokenType: string
  expiresAtUtc: string
  sessionId?: string
  idleExpiresAtUtc?: string
  sessionExpiresAtUtc?: string
}

export type ChangePasswordRequest = {
  currentPassword: string
  newPassword: string
}

export type LogoutResponse = {
  message: string
}
