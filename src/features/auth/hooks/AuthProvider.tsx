import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react"
import { QueryClientContext } from "@tanstack/react-query"
import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  recordSessionActivity,
  refreshSession,
  withBrowserSessionLock,
} from "@/features/auth/api/auth-api"
import {
  applyAuthUserToSession,
  BROWSER_SESSION_KEY,
  clearAuthSession,
  clearBrowserSessionId,
  readAuthSession,
  readBrowserSessionId,
  saveAuthSession,
  saveBrowserSessionId,
} from "@/features/auth/api/auth-storage"
import {
  registerSessionRenewal,
  subscribeToUnauthorized,
} from "@/features/auth/api/auth-events"
import { ApiError } from "@/services/api-error"
import type { LoginResponse } from "@/features/auth/types/auth"
import {
  AuthContext,
  type AuthContextValue,
} from "@/features/auth/hooks/auth-context"

type AuthProviderProps = {
  children: ReactNode
}

const REFRESH_LEAD_MS = 30_000
const RETRY_DELAY_MS = 5_000
const ACTIVITY_INTERVAL_MS = 30_000

export default function AuthProvider({ children }: AuthProviderProps) {
  const queryClient = useContext(QueryClientContext)
  const [initialSession] = useState<LoginResponse | null>(() =>
    readAuthSession(true),
  )
  const [initialSessionId] = useState(() =>
    initialSession ? initialSession.sessionId ?? null : readBrowserSessionId(),
  )
  const [session, setSession] = useState<LoginResponse | null>(initialSession)
  const [isInitializing, setIsInitializing] = useState(
    initialSession !== null || initialSessionId !== null,
  )
  const sessionRef = useRef(initialSession)
  const generation = useRef(0)
  const renewal = useRef<{ sessionId: string; promise: Promise<LoginResponse | null> } | null>(null)
  const loginInFlight = useRef<Promise<void> | null>(null)

  const hasStartedInitialization = useRef(false)

  const applySession = useCallback((next: LoginResponse | null) => {
    if (sessionRef.current?.id !== next?.id) queryClient?.clear()
    sessionRef.current = next
    if (next) saveAuthSession(next)
    else clearAuthSession()
    setSession(next)
  }, [queryClient])

  const expireSession = useCallback((sessionId?: string) => {
    if (sessionRef.current?.sessionId && sessionRef.current.sessionId !== sessionId) return
    generation.current++
    if (sessionId) clearBrowserSessionId(sessionId)
    applySession(null)
  }, [applySession])

  const renewSession = useCallback((sessionId: string) => {
    if (renewal.current?.sessionId === sessionId) return renewal.current.promise

    const startedAt = generation.current
    const sharedSession = readBrowserSessionId() === sessionId
    const isCurrent = () => generation.current === startedAt &&
      (!sharedSession || readBrowserSessionId() === sessionId) &&
      (!sessionRef.current?.sessionId || sessionRef.current.sessionId === sessionId)

    const promise = withBrowserSessionLock(async () => {
      for (let attempt = 0; attempt < 3 && isCurrent(); attempt++) {
        try {
          const next = await refreshSession(sessionId)
          if (!isCurrent() || next.sessionId !== sessionId) return null
          const latest = sessionRef.current
          const idleExpiresAtUtc = latest?.sessionId === sessionId &&
            Date.parse(latest.idleExpiresAtUtc ?? "") > Date.parse(next.idleExpiresAtUtc ?? "")
            ? latest.idleExpiresAtUtc
            : next.idleExpiresAtUtc
          const updated = { ...next, idleExpiresAtUtc }
          applySession(updated)
          return updated
        } catch (error) {
          if (error instanceof ApiError) {
            if (error.status === 401 || error.status === 403) {
              if (isCurrent()) expireSession(sessionId)
              return null
            }
            if (error.status === 409 && attempt < 2) {
              await new Promise<void>((resolve) => window.setTimeout(resolve, 250))
              continue
            }
          }
          throw error
        }
      }
      return null
    }).finally(() => {
      if (renewal.current?.promise === promise) renewal.current = null
    })

    renewal.current = { sessionId, promise }
    return promise
  }, [applySession, expireSession])

  useEffect(() => registerSessionRenewal(async (sessionId) => {
    const current = sessionRef.current
    if (current?.sessionId !== sessionId) return null
    if (Date.parse(current.expiresAtUtc) > Date.now()) return current.accessToken
    return (await renewSession(sessionId))?.accessToken ?? null
  }), [renewSession])

  useEffect(
    () =>
      subscribeToUnauthorized((accessToken) => {
        const current = sessionRef.current
        if (current?.accessToken === accessToken) expireSession(current.sessionId)
      }),
    [expireSession],
  )

  useEffect(() => {
    if (!session) return

    const expiresAt = Date.parse(session.expiresAtUtc)
    if (!Number.isFinite(expiresAt)) return

    const sessionId = session.sessionId
    if (!sessionId) {
      const timer = window.setTimeout(() => {
        if (sessionRef.current === session) expireSession()
      }, Math.max(expiresAt - Date.now(), 0))
      return () => window.clearTimeout(timer)
    }

    const idleExpiresAt = Date.parse(session.idleExpiresAtUtc ?? "")
    const absoluteDeadline = Date.parse(session.sessionExpiresAtUtc ?? "")
    const deadline = Math.min(idleExpiresAt, absoluteDeadline)
    // A token capped by the session deadline cannot get a longer lifetime
    // without fresh activity. Wait for that deadline before checking again.
    const refreshAt = expiresAt === deadline ? expiresAt + 1_000 : expiresAt - REFRESH_LEAD_MS
    let timer: number | undefined
    let disposed = false

    const renew = async () => {
      if (disposed) return
      window.clearTimeout(timer)
      try {
        const next = await renewSession(sessionId)
        if (!next && !disposed && sessionRef.current?.sessionId === sessionId) {
          expireSession(sessionId)
        }
      } catch {
        if (disposed) return
        if (Date.now() >= deadline) expireSession(sessionId)
        else timer = window.setTimeout(() => void renew(), RETRY_DELAY_MS)
      }
    }

    const resume = () => {
      if (document.visibilityState !== "hidden" && Date.now() >= refreshAt) void renew()
    }
    timer = window.setTimeout(() => void renew(), Math.max(0, refreshAt - Date.now()))
    window.addEventListener("online", resume)
    document.addEventListener("visibilitychange", resume)

    return () => {
      disposed = true
      window.clearTimeout(timer)
      window.removeEventListener("online", resume)
      document.removeEventListener("visibilitychange", resume)
    }
  }, [session, expireSession, renewSession])

  const sessionId = session?.sessionId
  useEffect(() => {
    if (!sessionId) return
    let lastAttempt = 0
    let pending = false
    const reportActivity = async () => {
      const current = sessionRef.current
      const now = Date.now()
      if (document.visibilityState === "hidden" || current?.sessionId !== sessionId ||
          pending || now - lastAttempt < ACTIVITY_INTERVAL_MS) return

      lastAttempt = now
      pending = true
      try {
        const active = Date.parse(current.expiresAtUtc) > now
          ? current
          : await renewSession(sessionId)
        if (!active || sessionRef.current?.sessionId !== sessionId) return

        const { idleExpiresAtUtc } = await recordSessionActivity(active.accessToken)
        const latest = sessionRef.current
        if (latest?.sessionId === sessionId &&
            Date.parse(idleExpiresAtUtc) > Date.parse(latest.idleExpiresAtUtc ?? "")) {
          applySession({ ...latest, idleExpiresAtUtc })
        }
      } catch (error) {
        if (error instanceof ApiError && error.status === 401 &&
            sessionRef.current?.accessToken === current.accessToken) {
          // Check the cookie session in case the bearer expired during the request.
          void renewSession(sessionId).catch(() => undefined)
        }
      } finally {
        pending = false
      }
    }
    const onActivity = () => { void reportActivity() }
    const onSessionChanged = (event: StorageEvent) => {
      if (event.key === BROWSER_SESSION_KEY && event.oldValue === sessionId &&
          event.newValue !== sessionId) expireSession(sessionId)
    }
    window.addEventListener("pointerdown", onActivity)
    window.addEventListener("keydown", onActivity)
    window.addEventListener("wheel", onActivity, { passive: true })
    window.addEventListener("storage", onSessionChanged)
    return () => {
      window.removeEventListener("pointerdown", onActivity)
      window.removeEventListener("keydown", onActivity)
      window.removeEventListener("wheel", onActivity)
      window.removeEventListener("storage", onSessionChanged)
    }
  }, [sessionId, applySession, expireSession, renewSession])

  useEffect(() => {
    if (hasStartedInitialization.current) return
    hasStartedInitialization.current = true

    async function restoreSession() {
      try {
        if (initialSessionId) {
          await renewSession(initialSessionId)
        } else if (initialSession) {
          const currentUser = await getCurrentUser(initialSession.accessToken)
          if (sessionRef.current === initialSession) {
            applySession(applyAuthUserToSession(initialSession, currentUser))
          }
        }
      } catch (error) {
        if (error instanceof ApiError && error.status === 401 &&
            sessionRef.current === initialSession) {
          expireSession(initialSessionId ?? undefined)
        }
      } finally {
        setIsInitializing(false)
      }
    }

    void restoreSession()
  }, [applySession, expireSession, initialSession, initialSessionId, renewSession])

  const login = useCallback(
    (request: Parameters<AuthContextValue["login"]>[0]) => {
      if (loginInFlight.current) return loginInFlight.current
      const promise = withBrowserSessionLock(async () => {
        const result = await loginRequest(request)
        generation.current++
        if (result.sessionId) saveBrowserSessionId(result.sessionId)
        applySession(result)
        setIsInitializing(false)
      }).finally(() => { loginInFlight.current = null })
      loginInFlight.current = promise
      return promise
    },
    [applySession],
  )

  const logout = useCallback(async () => {
    const current = sessionRef.current
    expireSession(current?.sessionId)
    try {
      await withBrowserSessionLock(() => logoutRequest(current?.sessionId, current?.accessToken))
    } catch {
      // Keep the browser signed out if the API is unreachable.
    }
  }, [expireSession])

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
