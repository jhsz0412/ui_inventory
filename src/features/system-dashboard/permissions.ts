/**
 * Permission codes enforced by the System Dashboard endpoints.
 *
 * The frontend only uses these codes to hide unavailable pages and actions.
 * The backend authorization policies remain the source of truth.
 */
export const SYSTEM_DASHBOARD_PERMISSIONS = {
  read: "system.dashboard.read",
} as const;
