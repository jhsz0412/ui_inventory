import type { ReactNode } from "react";
import {
  CalendarDays,
  KeyRound,
  LoaderCircle,
  Pencil,
  ShieldCheck,
  Users,
} from "lucide-react";

import { useRole } from "@/features/organization/roles/hooks/use-roles";
import type { Role } from "@/features/organization/roles/types/role";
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

type RoleDetailsDialogProps = {
  roleId: string;
  onClose: () => void;
  onEdit: (roleId: string) => void;
  onManagePermissions: (role: Role) => void;
  onViewAssignedUsers?: (role: Role) => void;
  canEdit?: boolean;
  canManagePermissions?: boolean;
  canViewAssignedUsers?: boolean;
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
  onViewAssignedUsers,
  canEdit = true,
  canManagePermissions = true,
  canViewAssignedUsers = false,
}: RoleDetailsDialogProps) {
  const roleQuery = useRole(roleId);
  const role = roleQuery.data;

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
          <SheetTitle className="mt-1">Role details</SheetTitle>
          <SheetDescription className="mt-1">
            Review role information and jump to related access settings.
          </SheetDescription>
        </SheetHeader>

        {roleQuery.isPending ? (
          <SheetBody className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading role details...
          </SheetBody>
        ) : roleQuery.isError ? (
          <SheetBody className="space-y-4 text-center">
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
            </div>
          </SheetBody>
        ) : role ? (
          <SheetBody className="space-y-5">
            <div className="flex items-start gap-4 rounded-xl border border-border bg-muted/30 p-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <ShieldCheck className="size-5" aria-hidden="true" />
              </span>

              <div className="min-w-0 flex-1">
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

            {(canManagePermissions || (canViewAssignedUsers && onViewAssignedUsers)) && (
              <div className="flex flex-wrap gap-2">
                {canManagePermissions && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onManagePermissions(role)}
                    className="h-9 px-3"
                  >
                    <KeyRound className="size-4" aria-hidden="true" />
                    Manage permissions
                  </Button>
                )}
                {canViewAssignedUsers && onViewAssignedUsers && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onViewAssignedUsers(role)}
                    className="h-9 px-3"
                  >
                    <Users className="size-4" aria-hidden="true" />
                    View assigned users
                  </Button>
                )}
              </div>
            )}

            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailItem label="Name">{role.name}</DetailItem>
              <DetailItem label="Date created">
                <span className="inline-flex items-center gap-2">
                  <CalendarDays
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  {formatDateTime(role.createdUtc)}
                </span>
              </DetailItem>
              <div className="sm:col-span-2">
                <DetailItem label="Description">
                  {role.description || "—"}
                </DetailItem>
              </div>
            </dl>
          </SheetBody>
        ) : (
          <SheetBody className="text-sm text-muted-foreground">
            This role could not be loaded.
          </SheetBody>
        )}

        <SheetFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 px-4"
          >
            Close
          </Button>
          {canEdit && role && (
            <Button
              type="button"
              onClick={() => onEdit(role.id)}
              className="h-10 px-4"
            >
              <Pencil className="size-4" aria-hidden="true" />
              Edit role
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
