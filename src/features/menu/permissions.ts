/**
 * Permission codes enforced by the Navigation menu endpoints.
 *
 * The frontend only uses these codes to hide unavailable pages and actions.
 * The backend authorization policies remain the source of truth.
 */
export const MENU_PERMISSIONS = {
  read: "navigation.menus.read",
  create: "navigation.menus.create",
  update: "navigation.menus.update",
  delete: "navigation.menus.delete",
} as const;
