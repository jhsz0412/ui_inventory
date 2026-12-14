import { useCallback, useMemo } from "react";

import { useAuth } from "@/features/auth/hooks/use-auth";
import { getPermissionsFromToken } from "@/features/auth/utils/jwt-permissions";

export function usePermissions() {
  const { accessToken } = useAuth();

  const permissions = useMemo(
    () => new Set(getPermissionsFromToken(accessToken)),
    [accessToken],
  );

  const hasPermission = useCallback(
    (permission: string) => permissions.has(permission),
    [permissions],
  );

  const hasAnyPermission = useCallback(
    (required: readonly string[]) =>
      required.some((permission) => permissions.has(permission)),
    [permissions],
  );

  const hasAllPermissions = useCallback(
    (required: readonly string[]) =>
      required.every((permission) => permissions.has(permission)),
    [permissions],
  );

  return {
    permissions,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
  };
}
