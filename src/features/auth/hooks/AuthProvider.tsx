import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
} from "@/features/auth/api/auth-api"
import {
  applyAuthUserToSession,
  clearAuthSession,
  readAuthSession,
  saveAuthSession,
} from "@/features/auth/api/auth-storage"
import { subscribeToUnauthorized } from "@/features/auth/api/auth-events"
import { ApiError } from "@/services/api-error"
import type { LoginResponse } from "@/features/auth/types/auth"
import {
  AuthContext,
  type AuthContextValue,
} from "@/features/auth/hooks/auth-context"

type AuthProviderProps = {
  children: ReactNode
}

export default function AuthProvider({ children }: AuthProviderProps) {
  const [initialSession] = useState<LoginResponse | null>(() =>
    readAuthSession(),
  )
  const [session, setSession] = useState<LoginResponse | null>(initialSession)
  // Without a stored session there is nothing to restore, so the app can go
  // straight to the unauthenticated state without a loading flash.
  const [isInitializing, setIsInitializing] = useState(
    initialSession !== null,
  )

  // Guards the restore effect against StrictMode's double invocation. The
  // effect is intentionally not cancelled on cleanup: React only simulates
  // remounting in development, so the restore must still finish.
  const hasStartedInitialization = useRef(false)

  useEffect(
    () =>
      subscribeToUnauthorized((accessToken) => {
        setSession((current) =>
          current?.accessToken === accessToken ? null : current,
        )
      }),
    [],
  )

  // The stored token expires mid-session (the backend issues 15-minute tokens
  // and has no refresh endpoint). Without this, later requests would go out
  // without a bearer token while the UI still believed the user was signed in.
  useEffect(() => {
    if (!session) return

    const expiresAt = Date.parse(session.expiresAtUtc)

    if (!Number.isFinite(expiresAt)) return

    const remaining = expiresAt - Date.now()

    // A zero-delay timer also covers an expiry that already passed. Both this
    // and the normal case update state from a timer callback, not the effect
    // body, so React does not schedule a cascading render.
    const timeoutId = window.setTimeout(() => {
      clearAuthSession()
      setSession(null)
    }, Math.max(remaining, 0))

    return () => window.clearTimeout(timeoutId)
  }, [session])

  useEffect(() => {
    if (hasStartedInitialization.current) return
    hasStartedInitialization.current = true

    async function restoreSession() {
      const storedSession = readAuthSession()

      if (!storedSession) {
        setSession(null)
        setIsInitializing(false)
        return
      }

      try {
        const currentUser = await getCurrentUser(storedSession.accessToken)
        const validatedSession = applyAuthUserToSession(
          storedSession,
          currentUser,
        )

        saveAuthSession(validatedSession)
        setSession(validatedSession)
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) {
          // The token is expired or revoked: the session is unusable.
          clearAuthSession()
          setSession(null)
        } else {
          // A network failure, 5xx or 403 says nothing about the token, so the
          // stored session is kept instead of being silently destroyed.
          setSession(storedSession)
        }
      } finally {
        setIsInitializing(false)
      }
    }

    void restoreSession()
  }, [])

  const login = useCallback(
    async (request: Parameters<AuthContextValue["login"]>[0]) => {
      const result = await loginRequest(request)

      saveAuthSession(result)
      setSession(result)
      setIsInitializing(false)
    },
    [],
  )

  const logout = useCallback(async () => {
    try {
      await logoutRequest()
    } catch {
      // Still clear the local session if the API request fails.
    } finally {
      clearAuthSession()
      setSession(null)
    }
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session
        ? {
            id: session.id,
            employeeId: session.employeeId,
            userName: session.userName,
            email: session.email,
          }
        : null,
      accessToken: session?.accessToken ?? null,
      isAuthenticated: session !== null,
      isInitializing,
      login,
      logout,
    }),
    [session, isInitializing, login, logout],
  )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
