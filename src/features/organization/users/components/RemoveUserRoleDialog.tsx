import { useMutation } from "@tanstack/react-query";
import { CircleAlert, LoaderCircle, UserMinus } from "lucide-react";

import { removeRoleFromUser } from "@/features/organization/users/api/user-role-api";
import type { Role } from "@/features/organization/roles/types/role";
import type { User } from "@/features/organization/users/types/user";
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

type RemoveUserRoleDialogProps = {
  user: User;
  role: Role;
  onClose: () => void;
  onRemoved: (updatedRoles: Role[], role: Role) => void;
};

function getRemoveErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 403) {
      return "You do not have permission to manage user roles.";
    }

    if (error.status === 400) {
      return error.message || "The role assignment is invalid.";
    }

    if (error.status === 404) {
      return "The user or role assignment could not be found. Refresh and try again.";
    }

    return error.message;
  }

  return "Unable to remove the role assignment. Please try again.";
}

export default function RemoveUserRoleDialog({
  user,
  role,
  onClose,
  onRemoved,
}: RemoveUserRoleDialogProps) {
  const removeMutation = useMutation({
    mutationFn: () => removeRoleFromUser(user.id, role.id),
    onSuccess: (updatedRoles) => {
      onRemoved(updatedRoles, role);
    },
  });

  const isRemoving = removeMutation.isPending;

  return (
    <Dialog
      open
      disablePointerDismissal={isRemoving}
      onOpenChange={(open) => {
        if (!open && !isRemoving) {
          onClose();
        }
      }}
    >
      <DialogContent className="max-w-md" showCloseButton={!isRemoving}>
        <DialogHeader>
          <DialogTitle>Remove role assignment?</DialogTitle>
          <DialogDescription>
            The role will no longer be assigned to this user. The user account
            and the role itself are not deleted.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Role to remove
          </p>
          <p className="mt-1 font-medium">{role.name}</p>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {role.description || "No description provided."}
          </p>

          <div className="mt-3 border-t border-border pt-3 text-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Assigned user
            </p>
            <p className="mt-1 font-medium">{user.userName}</p>
            <p className="mt-0.5 text-muted-foreground">{user.email}</p>
          </div>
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
            <span>{getRemoveErrorMessage(removeMutation.error)}</span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isRemoving}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => removeMutation.mutate()}
            disabled={isRemoving}
            className="h-10 px-4"
          >
            {isRemoving ? (
              <LoaderCircle
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <UserMinus className="size-4" aria-hidden="true" />
            )}
            {isRemoving ? "Removing..." : "Remove role"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
