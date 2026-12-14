import type { ReactNode } from "react";
import {
  CalendarDays,
  LoaderCircle,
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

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
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Group details</DialogTitle>
          <DialogDescription>
            View group information, record status, and membership.
          </DialogDescription>
        </DialogHeader>

        {groupQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading group details...
          </div>
        ) : groupQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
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
        ) : group ? (
          <>
            <div className="flex items-start gap-4 rounded-xl border border-border bg-muted/30 p-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Users className="size-5" aria-hidden="true" />
              </span>

              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {group.code}
                </p>
                <p className="mt-0.5 truncate text-base font-semibold">
                  {group.name}
                </p>
                <StatusBadge isActive={group.isActive} className="mt-2" />
              </div>
            </div>

            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailItem label="Group code">{group.code}</DetailItem>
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

            <div className="rounded-lg border border-border bg-background p-3 text-xs leading-5 text-muted-foreground">
              Group membership is a snapshot. Changing an employee&apos;s
              department does not automatically change existing group
              membership. Deactivating a group does not remove its members.
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="h-10 px-4"
              >
                Close
              </Button>
              {canChangeStatus && (
                <Button
                  type="button"
                  variant={group.isActive ? "destructive" : "default"}
                  onClick={() => onStatusChange(group)}
                  className="h-10 px-4"
                >
                  {group.isActive ? "Deactivate" : "Activate"}
                </Button>
              )}
              {canEdit && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onEdit(group.id)}
                  className="h-10 px-4"
                >
                  Edit group
                </Button>
              )}
              {canManageMembers && (
                <Button
                  type="button"
                  onClick={() => onManageMembers(group)}
                  className="h-10 px-4"
                >
                  <UserCog className="size-4" aria-hidden="true" />
                  Manage members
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
