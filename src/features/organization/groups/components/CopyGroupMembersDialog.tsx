import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { copyGroupMembers } from "@/features/organization/groups/api/group-member-api";
import { groupMembersQueryKey } from "@/features/organization/groups/hooks/use-group-members";
import { useGroups } from "@/features/organization/groups/hooks/use-groups";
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

type CopyGroupMembersDialogProps = {
  groupId: string;
  onClose: () => void;
  onSuccess: (sourceMembers: number) => void;
};

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

function getErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "The source or destination group could not be found. The list may be out of date.";
    }

    return error.message;
  }

  return "Unable to copy group members. Please try again.";
}

export default function CopyGroupMembersDialog({
  groupId,
  onClose,
  onSuccess,
}: CopyGroupMembersDialogProps) {
  const queryClient = useQueryClient();
  const groupsQuery = useGroups();
  const [sourceGroupId, setSourceGroupId] = useState("");

  const sourceGroups = useMemo(() => {
    return (groupsQuery.data ?? []).filter((group) => group.id !== groupId);
  }, [groupsQuery.data, groupId]);

  const copyMutation = useMutation({
    mutationFn: () => copyGroupMembers(groupId, sourceGroupId),
    onSuccess: async (response) => {
      await queryClient.invalidateQueries({
        queryKey: groupMembersQueryKey(groupId),
      });

      onSuccess(response.sourceMembers);
    },
  });

  const isBusy = copyMutation.isPending;
  const hasSourceGroups = sourceGroups.length > 0;

  return (
    <Dialog
      open
      disablePointerDismissal={isBusy}
      onOpenChange={(open) => {
        if (!open && !isBusy) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-md" showCloseButton={!isBusy}>
        <DialogHeader>
          <DialogTitle>Copy members from another group</DialogTitle>
          <DialogDescription>
            Members from the selected group are added to this group. Employees
            who are already members are not duplicated.
          </DialogDescription>
        </DialogHeader>

        {groupsQuery.isPending ? (
          <p
            role="status"
            className="py-4 text-center text-sm text-muted-foreground"
          >
            Loading groups...
          </p>
        ) : groupsQuery.isError ? (
          <div className="space-y-3 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
            <p>
              {groupsQuery.error instanceof Error
                ? groupsQuery.error.message
                : "Unable to load groups."}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void groupsQuery.refetch()}
              className="h-9 px-3"
            >
              Try again
            </Button>
          </div>
        ) : !hasSourceGroups ? (
          <p className="rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
            There are no other groups available to copy from.
          </p>
        ) : (
          <div className="space-y-2">
            <label htmlFor="copy-source-group" className="text-sm font-medium">
              Source group
            </label>
            <select
              id="copy-source-group"
              value={sourceGroupId}
              onChange={(event) => setSourceGroupId(event.target.value)}
              className={selectClassName}
              aria-required="true"
            >
              <option value="">Select a source group</option>
              {sourceGroups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.code} — {group.name}
                  {!group.isActive ? " (Inactive)" : ""}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">
              Copying from the same group is not allowed.
            </p>
          </div>
        )}

        {copyMutation.isError && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{getErrorMessage(copyMutation.error)}</span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isBusy}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => copyMutation.mutate()}
            disabled={
              isBusy ||
              groupsQuery.isPending ||
              groupsQuery.isError ||
              !hasSourceGroups ||
              !sourceGroupId
            }
            className="h-10 px-4"
          >
            {isBusy ? "Copying..." : "Copy members"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
