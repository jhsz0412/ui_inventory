import type { ReactNode } from "react";
import { Briefcase, CalendarDays, LoaderCircle } from "lucide-react";

import { usePosition } from "@/features/organization/positions/hooks/use-positions";
import type { Position } from "@/features/organization/positions/types/position";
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

type PositionDetailsDialogProps = {
  positionId: string;
  onClose: () => void;
  onEdit: (positionId: string) => void;
  onStatusChange: (position: Position) => void;
  canEdit?: boolean;
  canChangeStatus?: boolean;
};

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This position could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return "You do not have permission to view this position.";
    }

    return error.message;
  }

  return "Unable to load the position details. Please try again.";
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

export default function PositionDetailsDialog({
  positionId,
  onClose,
  onEdit,
  onStatusChange,
  canEdit = true,
  canChangeStatus = true,
}: PositionDetailsDialogProps) {
  const positionQuery = usePosition(positionId);
  const position = positionQuery.data;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Position details</DialogTitle>
          <DialogDescription>
            View position information and record status.
          </DialogDescription>
        </DialogHeader>

        {positionQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading position details...
          </div>
        ) : positionQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load position details</p>
            <p className="text-sm text-muted-foreground">
              {getLoadErrorMessage(positionQuery.error)}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void positionQuery.refetch()}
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
        ) : position ? (
          <>
            <div className="flex items-start gap-4 rounded-xl border border-border bg-muted/30 p-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Briefcase className="size-5" aria-hidden="true" />
              </span>

              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {position.code}
                </p>
                <p className="mt-0.5 truncate text-base font-semibold">
                  {position.name}
                </p>
                <StatusBadge isActive={position.isActive} className="mt-2" />
              </div>
            </div>

            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailItem label="Position code">{position.code}</DetailItem>
              <DetailItem label="Position name">{position.name}</DetailItem>

              <DetailItem label="Status">
                <StatusBadge isActive={position.isActive} />
              </DetailItem>

              <DetailItem label="Date created">
                <span className="inline-flex items-center gap-2">
                  <CalendarDays
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  {formatDateTime(position.createdAtUtc)}
                </span>
              </DetailItem>
            </dl>

            <div className="rounded-lg border border-border bg-background p-3 text-xs leading-5 text-muted-foreground">
              Deactivating a position does not delete it. Inactive positions
              cannot be selected for new employee assignments.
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
                  variant={position.isActive ? "destructive" : "default"}
                  onClick={() => onStatusChange(position)}
                  className="h-10 px-4"
                >
                  {position.isActive ? "Deactivate" : "Activate"}
                </Button>
              )}
              {canEdit && (
                <Button
                  type="button"
                  onClick={() => onEdit(position.id)}
                  className="h-10 px-4"
                >
                  Edit position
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
