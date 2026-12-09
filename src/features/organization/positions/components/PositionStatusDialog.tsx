import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { updatePositionStatus } from "@/features/organization/positions/api/position-api";
import { positionsQueryKey } from "@/features/organization/positions/hooks/use-positions";
import type { Position } from "@/features/organization/positions/types/position";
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

type PositionStatusDialogProps = {
  position: Position;
  onClose: () => void;
  onSuccess: (isActive: boolean) => void;
};

function getStatusErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This position could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return "You do not have permission to change position status.";
    }

    return error.message;
  }

  return "Unable to update the position status. Please try again.";
}

export default function PositionStatusDialog({
  position,
  onClose,
  onSuccess,
}: PositionStatusDialogProps) {
  const queryClient = useQueryClient();
  const nextIsActive = !position.isActive;

  const statusMutation = useMutation({
    mutationFn: () => updatePositionStatus(position.id, nextIsActive),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: positionsQueryKey,
      });

      onSuccess(nextIsActive);
    },
  });

  return (
    <Dialog
      open
      disablePointerDismissal={statusMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !statusMutation.isPending) {
          onClose();
        }
      }}
    >
      <DialogContent
        className="max-w-md"
        showCloseButton={!statusMutation.isPending}
      >
        <DialogHeader>
          <DialogTitle>
            {nextIsActive ? "Activate position?" : "Deactivate position?"}
          </DialogTitle>
          <DialogDescription>
            {nextIsActive
              ? "The position will be marked active and can be selected for new employee assignments."
              : "The position will be marked inactive. This does not delete the position or change existing employee assignments."}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <p className="font-medium">{position.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">{position.code}</p>
        </div>

        {statusMutation.isError && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{getStatusErrorMessage(statusMutation.error)}</span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={statusMutation.isPending}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={nextIsActive ? "default" : "destructive"}
            onClick={() => statusMutation.mutate()}
            disabled={statusMutation.isPending}
            className="h-10 px-4"
          >
            {statusMutation.isPending
              ? "Updating..."
              : nextIsActive
                ? "Activate position"
                : "Deactivate position"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
