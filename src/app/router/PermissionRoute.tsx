import type { ReactNode } from "react";
import { Outlet } from "react-router-dom";

import ForbiddenState from "@/features/auth/components/ForbiddenState";
import { usePermissions } from "@/features/auth/hooks/use-permissions";

type PermissionRouteProps = {
  /** Permission code required to render the nested route. */
  permission: string;
  title?: string;
  description?: ReactNode;
};

/**
 * Authorization guard for authenticated routes.
 *
 * Authentication is handled by `ProtectedRoute`; this guard only decides
 * whether the authenticated user may see the page. A missing permission shows
 * a Forbidden state instead of redirecting to login, because the session is
 * still valid.
 */
export default function PermissionRoute({
  permission,
  title,
  description,
}: PermissionRouteProps) {
  const { hasPermission } = usePermissions();

  if (!hasPermission(permission)) {
    return (
      <ForbiddenState
        title={title}
        description={
          description ??
          `This page requires the ${permission} permission. Ask an administrator to grant it to your role.`
        }
      />
    );
  }

  return <Outlet />;
}
