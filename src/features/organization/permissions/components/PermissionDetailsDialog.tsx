import type { ReactNode } from "react";
import { CalendarDays, KeyRound, LoaderCircle, Pencil } from "lucide-react";

import { usePermission } from "@/features/organization/permissions/hooks/use-permissions";
import {
  getPermissionModuleKey,
  getPermissionModuleLabel,
} from "@/features/organization/permissions/utils/permission-utils";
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

type PermissionDetailsDialogProps = {
  permissionId: string;
  onClose: () => void;
  onEdit: (permissionId: string) => void;
  canEdit?: boolean;
};

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 404) {
      return "This permission could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return "You do not have permission to view this permission.";
    }

    return error.message;
  }

  return "Unable to load the permission details. Please try again.";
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

export default function PermissionDetailsDialog({
  permissionId,
  onClose,
  onEdit,
  canEdit = true,
}: PermissionDetailsDialogProps) {
  const permissionQuery = usePermission(permissionId);
  const permission = permissionQuery.data;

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
          <SheetTitle className="mt-1">Permission details</SheetTitle>
          <SheetDescription className="mt-1">
            Review permission metadata and catalog usage.
          </SheetDescription>
        </SheetHeader>

        {permissionQuery.isPending ? (
          <SheetBody className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading permission details...
          </SheetBody>
        ) : permissionQuery.isError ? (
          <SheetBody className="space-y-4 text-center">
            <p className="font-medium">Unable to load permission details</p>
            <p className="text-sm text-muted-foreground">
              {getLoadErrorMessage(permissionQuery.error)}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void permissionQuery.refetch()}
                className="h-10 px-4"
              >
                Try again
              </Button>
            </div>
          </SheetBody>
        ) : permission ? (
          <SheetBody className="space-y-5">
            <div className="flex items-start gap-4 rounded-xl border border-border bg-muted/30 p-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <KeyRound className="size-5" aria-hidden="true" />
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Permission
                </p>
                <p className="mt-0.5 truncate text-base font-semibold">
                  {permission.name}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                    {getPermissionModuleLabel(
                      getPermissionModuleKey(permission.code),
                    )}
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {permission.code}
                  </span>
                </div>
              </div>
            </div>

            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailItem label="Name">{permission.name}</DetailItem>
              <DetailItem label="Code">
                <span className="font-mono text-xs">{permission.code}</span>
              </DetailItem>
              <DetailItem label="Module">
                {getPermissionModuleLabel(
                  getPermissionModuleKey(permission.code),
                )}
              </DetailItem>
              <DetailItem label="Date created">
                <span className="inline-flex items-center gap-2">
                  <CalendarDays
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  {formatDateTime(permission.createdUtc)}
                </span>
              </DetailItem>
              <div className="sm:col-span-2">
                <DetailItem label="Description">
                  {permission.description || "—"}
                </DetailItem>
              </div>
            </dl>
          </SheetBody>
        ) : (
          <SheetBody className="text-sm text-muted-foreground">
            This permission could not be loaded.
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
          {canEdit && permission && (
            <Button
              type="button"
              onClick={() => onEdit(permission.id)}
              className="h-10 px-4"
            >
              <Pencil className="size-4" aria-hidden="true" />
              Edit permission
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
