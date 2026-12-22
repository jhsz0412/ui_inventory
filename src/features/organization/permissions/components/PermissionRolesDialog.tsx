import { useMemo } from "react";
import {
  KeyRound,
  LoaderCircle,
  ShieldCheck,
  ShieldOff,
} from "lucide-react";

import { usePermissionRoles } from "@/features/organization/roles/hooks/use-role-permissions";
import type { Permission } from "@/features/organization/permissions/types/permission";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

type PermissionRolesDialogProps = {
  permission: Permission;
  onClose: () => void;
};

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 403) {
      return "You do not have permission to view role assignments.";
    }

    if (error.status === 404) {
      return "This permission could not be found. It may have been removed.";
    }

    return error.message;
  }

  return "Unable to load the roles assigned to this permission. Please try again.";
}

export default function PermissionRolesDialog({
  permission,
  onClose,
}: PermissionRolesDialogProps) {
  const rolesQuery = usePermissionRoles(permission.id);
  const roles = useMemo(() => rolesQuery.data ?? [], [rolesQuery.data]);

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent className="max-w-2xl">
        <SheetHeader>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Identity
          </p>
          <SheetTitle className="mt-1">Assigned roles</SheetTitle>
          <SheetDescription className="mt-1">
            Roles that currently grant the permission &quot;{permission.code}
            &quot;. Removing role assignments is managed from the Roles screen.
          </SheetDescription>
        </SheetHeader>

        <SheetBody className="space-y-5">
          <div className="flex items-start gap-4 rounded-xl border border-border bg-muted/30 p-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <KeyRound className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] font-medium">
                  {permission.code}
                </span>
                <p className="text-sm font-semibold">{permission.name}</p>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                {permission.description || "No description provided."}
              </p>
            </div>
          </div>

          {rolesQuery.isPending ? (
            <div
              role="status"
              className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
            >
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              Loading assigned roles...
            </div>
          ) : rolesQuery.isError ? (
            <div className="space-y-4 py-6 text-center">
              <p className="font-medium">Unable to load assigned roles</p>
              <p className="text-sm text-muted-foreground">
                {getLoadErrorMessage(rolesQuery.error)}
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => void rolesQuery.refetch()}
                className="h-10 px-4"
              >
                Try again
              </Button>
            </div>
          ) : roles.length === 0 ? (
            <div className="flex flex-col items-center rounded-xl border border-dashed border-border p-8 text-center">
              <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <ShieldOff className="size-5" aria-hidden="true" />
              </span>
              <p className="mt-3 font-medium">No roles assigned</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                This permission is not granted by any role yet. Assign it from
                the Roles screen using Manage permissions.
              </p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-xl border border-border">
              <header className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
                <h3 className="text-sm font-semibold">Assigned roles</h3>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {roles.length}
                </span>
              </header>

              <ul className="divide-y divide-border">
                {roles.map((role) => (
                  <li
                    key={role.id}
                    className="flex items-start gap-3 p-3 hover:bg-muted/30"
                  >
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                      <ShieldCheck className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{role.name}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {role.description || "No description provided."}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Created {formatDateTime(role.createdUtc)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </SheetBody>

        <SheetFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 px-4"
          >
            Close
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
