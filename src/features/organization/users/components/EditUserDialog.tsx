import { LoaderCircle } from "lucide-react";

import UserForm from "@/features/organization/users/components/UserForm";
import { useUser } from "@/features/organization/users/hooks/use-users";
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

type EditUserDialogProps = {
  userId: string;
  onClose: () => void;
  onSuccess: () => void;
};

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This user could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return "You do not have permission to view this user.";
    }

    return error.message;
  }

  return "Unable to load the user details. Please try again.";
}

export default function EditUserDialog({
  userId,
  onClose,
  onSuccess,
}: EditUserDialogProps) {
  const userQuery = useUser(userId);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit user</DialogTitle>
          <DialogDescription>
            Update the user account information.
          </DialogDescription>
        </DialogHeader>

        {userQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading user details...
          </div>
        ) : userQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load user details</p>
            <p className="text-sm text-muted-foreground">
              {getLoadErrorMessage(userQuery.error)}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void userQuery.refetch()}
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
        ) : userQuery.data ? (
          <UserForm
            key={userQuery.data.id}
            user={userQuery.data}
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
