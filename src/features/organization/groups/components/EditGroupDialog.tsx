import { LoaderCircle } from "lucide-react";

import GroupForm from "@/features/organization/groups/components/GroupForm";
import { useGroup } from "@/features/organization/groups/hooks/use-groups";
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

type EditGroupDialogProps = {
  groupId: string;
  onClose: () => void;
  onSuccess: () => void;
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

export default function EditGroupDialog({
  groupId,
  onClose,
  onSuccess,
}: EditGroupDialogProps) {
  const groupQuery = useGroup(groupId);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit group</DialogTitle>
          <DialogDescription>
            Update the group code or name. Both fields are required.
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
        ) : groupQuery.data ? (
          <GroupForm
            key={groupQuery.data.id}
            group={groupQuery.data}
            onCancel={onClose}
            onSuccess={onSuccess}
          />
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
