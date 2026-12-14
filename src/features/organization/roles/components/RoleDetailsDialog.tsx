import type { ReactNode } from "react";
import { CalendarDays, LoaderCircle, ShieldCheck } from "lucide-react";

import { useRole } from "@/features/organization/roles/hooks/use-roles";
import type { Role } from "@/features/organization/roles/types/role";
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

type RoleDetailsDialogProps = {
  roleId: string;
  onClose: () => void;
  onEdit: (roleId: string) => void;
  onManagePermissions: (role: Role) => void;
  canEdit?: boolean;
  canManagePermissions?: boolean;
};

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 404) {
      return "This role could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return "You do not have permission to view this role.";
    }

    return error.message;
  }

  return "Unable to load the role details. Please try again.";
}

function DetailItem({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm font-medium">{children}</dd>
    </div>
  );
}

export default function RoleDetailsDialog({
  roleId,
  onClose,
  onEdit,
  onManagePermissions,
  canEdit = true,
  canManagePermissions = true,
}: RoleDetailsDialogProps) {
  const roleQuery = useRole(roleId);
  const role = roleQuery.data;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Role details</DialogTitle>
          <DialogDescription>
            View the role information and manage its permissions.
          </DialogDescription>
        </DialogHeader>

        {roleQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading role details...
          </div>
        ) : roleQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load role details</p>
            <p className="text-sm text-muted-foreground">
              {getLoadErrorMessage(roleQuery.error)}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void roleQuery.refetch()}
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
        ) : role ? (
          <>
            <div className="flex items-start gap-4 rounded-xl border border-border bg-muted/30 p-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <ShieldCheck className="size-5" aria-hidden="true" />
              </span>

              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Role
                </p>
                <p className="mt-0.5 truncate text-base font-semibold">
                  {role.name}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {role.description || "No description provided."}
                </p>
              </div>
            </div>

            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailItem label="Name">{role.name}</DetailItem>
              <DetailItem label="Description">
                {role.description || "—"}
              </DetailItem>
              <DetailItem label="Date created">
                <span className="inline-flex items-center gap-2">
                  <CalendarDays
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  {formatDateTime(role.createdUtc)}
                </span>
              </DetailItem>
            </dl>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="h-10 px-4"
              >
                Close
              </Button>
              {canManagePermissions && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => onManagePermissions(role)}
                  className="h-10 px-4"
                >
                  Manage permissions
                </Button>
              )}
              {canEdit && (
                <Button
                  type="button"
                  onClick={() => onEdit(role.id)}
                  className="h-10 px-4"
                >
                  Edit role
                </Button>
              )}
            </DialogFooter>
          </>
        ) : (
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
        )}
      </DialogContent>
    </Dialog>
  );
}
