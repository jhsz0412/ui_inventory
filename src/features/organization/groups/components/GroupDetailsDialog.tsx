import type { ReactNode } from "react";
import {
  CalendarDays,
  LoaderCircle,
  Pencil,
  Power,
  UserCog,
  Users,
} from "lucide-react";

import { useGroup } from "@/features/organization/groups/hooks/use-groups";
import type { Group } from "@/features/organization/groups/types/group";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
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

type GroupDetailsDialogProps = {
  groupId: string;
  onClose: () => void;
  onEdit: (groupId: string) => void;
  onStatusChange: (group: Group) => void;
  onManageMembers: (group: Group) => void;
  canEdit?: boolean;
  canChangeStatus?: boolean;
  canManageMembers?: boolean;
};

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This group could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return "You do not have permission to view this group.";
    }

    return error.message;
  }

  return "Unable to load the group details. Please try again.";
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

export default function GroupDetailsDialog({
  groupId,
  onClose,
  onEdit,
  onStatusChange,
  onManageMembers,
  canEdit = true,
  canChangeStatus = true,
  canManageMembers = true,
}: GroupDetailsDialogProps) {
  const groupQuery = useGroup(groupId);
  const group = groupQuery.data;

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
            Organization
          </p>
          <SheetTitle className="mt-1">Group details</SheetTitle>
          <SheetDescription className="mt-1">
            Review group information, record status, and membership actions.
          </SheetDescription>
        </SheetHeader>

        {groupQuery.isPending ? (
          <SheetBody className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading group details...
          </SheetBody>
        ) : groupQuery.isError ? (
          <SheetBody className="space-y-4 text-center">
            <p className="font-medium">Unable to load group details</p>
            <p className="text-sm text-muted-foreground">
              {getLoadErrorMessage(groupQuery.error)}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void groupQuery.refetch()}
                className="h-10 px-4"
              >
                Try again
              </Button>
            </div>
          </SheetBody>
        ) : group ? (
          <SheetBody className="space-y-5">
            <div className="flex items-start gap-4 rounded-xl border border-border bg-muted/30 p-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Users className="size-5" aria-hidden="true" />
              </span>

              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {group.code}
                </p>
                <p className="mt-0.5 truncate text-base font-semibold">
                  {group.name}
                </p>
                <StatusBadge isActive={group.isActive} className="mt-2" />
              </div>
            </div>

            {canManageMembers && (
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onManageMembers(group)}
                  className="h-9 px-3"
                >
                  <UserCog className="size-4" aria-hidden="true" />
                  Manage members
                </Button>
              </div>
            )}

            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailItem label="Group code">
                <span className="font-mono text-xs">{group.code}</span>
              </DetailItem>
              <DetailItem label="Group name">{group.name}</DetailItem>

              <DetailItem label="Status">
                <StatusBadge isActive={group.isActive} />
              </DetailItem>

              <DetailItem label="Date created">
                <span className="inline-flex items-center gap-2">
                  <CalendarDays
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  {formatDateTime(group.createdAtUtc)}
                </span>
              </DetailItem>
            </dl>

            <div className="rounded-lg border border-border bg-muted/20 p-3 text-xs leading-5 text-muted-foreground">
              Group membership is a snapshot. Changing an employee&apos;s
              department does not automatically change existing group
              membership. Deactivating a group does not remove its members.
            </div>
          </SheetBody>
        ) : (
          <SheetBody className="text-sm text-muted-foreground">
            This group could not be loaded.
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
          {canChangeStatus && group && (
            <Button
              type="button"
              variant={group.isActive ? "destructive" : "secondary"}
              onClick={() => onStatusChange(group)}
              className="h-10 px-4"
            >
              <Power className="size-4" aria-hidden="true" />
              {group.isActive ? "Deactivate" : "Activate"}
            </Button>
          )}
          {canEdit && group && (
            <Button
              type="button"
              onClick={() => onEdit(group.id)}
              className="h-10 px-4"
            >
              <Pencil className="size-4" aria-hidden="true" />
              Edit group
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
