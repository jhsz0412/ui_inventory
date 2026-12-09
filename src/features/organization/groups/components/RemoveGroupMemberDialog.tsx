import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { removeGroupMember } from "@/features/organization/groups/api/group-member-api";
import { groupMembersQueryKey } from "@/features/organization/groups/hooks/use-group-members";
import type { GroupMember } from "@/features/organization/groups/types/group-member";
import { getGroupMemberName } from "@/features/organization/groups/utils/group-utils";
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

type RemoveGroupMemberDialogProps = {
  groupId: string;
  member: GroupMember;
  onClose: () => void;
  onSuccess: (member: GroupMember) => void;
};

function getErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This member or group could not be found. The list may be out of date.";
    }

    return error.message;
  }

  return "Unable to remove the member from the group. Please try again.";
}

export default function RemoveGroupMemberDialog({
  groupId,
  member,
  onClose,
  onSuccess,
}: RemoveGroupMemberDialogProps) {
  const queryClient = useQueryClient();

  const removeMutation = useMutation({
    mutationFn: () => removeGroupMember(groupId, member.employeeId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: groupMembersQueryKey(groupId),
      });

      onSuccess(member);
    },
  });

  return (
    <Dialog
      open
      disablePointerDismissal={removeMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !removeMutation.isPending) {
          onClose();
        }
      }}
    >
      <DialogContent
        className="max-w-md"
        showCloseButton={!removeMutation.isPending}
      >
        <DialogHeader>
          <DialogTitle>Remove member?</DialogTitle>
          <DialogDescription>
            This removes the employee from this group only. The employee record
            is not deleted.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <p className="font-medium">{getGroupMemberName(member)}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {member.employeeNumber}
          </p>
        </div>

        {removeMutation.isError && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{getErrorMessage(removeMutation.error)}</span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={removeMutation.isPending}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => removeMutation.mutate()}
            disabled={removeMutation.isPending}
            className="h-10 px-4"
          >
            {removeMutation.isPending ? "Removing..." : "Remove member"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
