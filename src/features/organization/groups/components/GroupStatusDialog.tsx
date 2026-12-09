import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { updateGroupStatus } from "@/features/organization/groups/api/group-api";
import { groupsQueryKey } from "@/features/organization/groups/hooks/use-groups";
import type { Group } from "@/features/organization/groups/types/group";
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

type GroupStatusDialogProps = {
  group: Group;
  onClose: () => void;
  onSuccess: (isActive: boolean) => void;
};

function getStatusErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This group could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return "You do not have permission to change group status.";
    }

    return error.message;
  }

  return "Unable to update the group status. Please try again.";
}

export default function GroupStatusDialog({
  group,
  onClose,
  onSuccess,
}: GroupStatusDialogProps) {
  const queryClient = useQueryClient();
  const nextIsActive = !group.isActive;

  const statusMutation = useMutation({
    mutationFn: () => updateGroupStatus(group.id, nextIsActive),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: groupsQueryKey,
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
            {nextIsActive ? "Activate group?" : "Deactivate group?"}
          </DialogTitle>
          <DialogDescription>
            {nextIsActive
              ? "The group will be marked active and can be used in new assignments."
              : "The group will be marked inactive. This does not delete the group or remove its members."}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <p className="font-medium">{group.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">{group.code}</p>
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
                ? "Activate group"
                : "Deactivate group"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
