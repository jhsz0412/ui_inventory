import { createContext } from "react"
import type { AuthUser, LoginRequest } from "@/features/auth/types/auth"

export type AuthContextValue = {
  user: AuthUser | null
  accessToken: string | null
  isAuthenticated: boolean
  /** True while the stored session is being validated against the backend. */
  isInitializing: boolean
  login: (request: LoginRequest) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
)
