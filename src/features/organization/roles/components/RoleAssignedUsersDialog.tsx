import { useMemo } from "react";
import { LoaderCircle, ShieldCheck, Users } from "lucide-react";

import { useRoleUsers } from "@/features/organization/users/hooks/use-user-roles";
import type { Role } from "@/features/organization/roles/types/role";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type RoleAssignedUsersDialogProps = {
  role: Role;
  onClose: () => void;
};

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 403) {
      return "You do not have permission to view users assigned to roles.";
    }

    if (error.status === 400) {
      return error.message || "The role identifier is invalid.";
    }

    if (error.status === 404) {
      return "This role could not be found. It may have been removed.";
    }

    return error.message;
  }

  return "Unable to load the users assigned to this role. Please try again.";
}

export default function RoleAssignedUsersDialog({
  role,
  onClose,
}: RoleAssignedUsersDialogProps) {
  const usersQuery = useRoleUsers(role.id);
  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Assigned users</DialogTitle>
          <DialogDescription>
            User accounts that currently hold the role &quot;{role.name}&quot;.
            Role assignments are managed from the Users screen.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-start gap-4 rounded-xl border border-border bg-muted/30 p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Selected role
            </p>
            <p className="mt-0.5 truncate text-base font-semibold">
              {role.name}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {role.description || "No description provided."}
            </p>
          </div>
        </div>

        {usersQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading assigned users...
          </div>
        ) : usersQuery.isError ? (
          <div className="space-y-4 py-8 text-center">
            <p className="font-medium">Unable to load assigned users</p>
            <p className="text-sm text-muted-foreground">
              {getLoadErrorMessage(usersQuery.error)}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void usersQuery.refetch()}
                className="h-10 px-4"
              >
                Try again
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={onClose}
                className="h-10 px-4"
              >
                Close
              </Button>
            </div>
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-border p-8 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Users className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">No users assigned</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              No user accounts currently hold this role. Assign the role from
              the Users screen using Manage roles.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border">
            <header className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
              <h3 className="text-sm font-semibold">User accounts</h3>
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                {users.length} {users.length === 1 ? "user" : "users"}
              </span>
            </header>

            <div className="max-h-[50vh] overflow-auto">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      Username
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      Email
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      Employee ID
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      Status
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      Date created
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-border">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-muted/30">
                      <td className="whitespace-nowrap px-4 py-3 font-medium">
                        {user.userName}
                      </td>

                      <td className="px-4 py-3">
                        <a
                          href={`mailto:${user.email}`}
                          className="text-primary hover:underline"
                        >
                          {user.email}
                        </a>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <span
                          className="font-mono text-xs text-muted-foreground"
                          title={user.employeeId}
                        >
                          {user.employeeId}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge isActive={user.isActive} />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {formatDateTime(user.createdUtc)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 px-4"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
