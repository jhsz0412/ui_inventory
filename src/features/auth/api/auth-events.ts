/**
 * Minimal event channel between the API client and the authentication layer.
 *
 * The API client must not import AuthProvider (that would create a circular
 * dependency), so it reports invalid sessions here and AuthProvider subscribes.
 */
type UnauthorizedListener = (accessToken: string) => void

const listeners = new Set<UnauthorizedListener>()

// A revoked token can be rejected by several concurrent requests. Only the
// first rejection is reported so the app redirects to login exactly once.
let lastReportedToken: string | null = null

export function subscribeToUnauthorized(
  listener: UnauthorizedListener,
): () => void {
  listeners.add(listener)

  return () => {
    listeners.delete(listener)
  }
}

export function notifyUnauthorized(accessToken: string) {
  if (!accessToken || accessToken === lastReportedToken) return

  lastReportedToken = accessToken

  for (const listener of [...listeners]) {
    try {
      listener(accessToken)
    } catch {
      // A failing listener must never break the API request that reported it.
    }
  }
}
