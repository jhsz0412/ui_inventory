import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { updateUserStatus } from "@/features/organization/users/api/user-api";
import { usersQueryKey } from "@/features/organization/users/hooks/use-users";
import type { Employee } from "@/features/organization/employees/types/employee";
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

type UserStatusDialogProps = {
  user: User;
  linkedEmployee?: Employee | null;
  onClose: () => void;
  onSuccess: (isActive: boolean) => void;
};

function getStatusErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This user could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return "You do not have permission to change user status.";
    }

    return error.message;
  }

  return "Unable to update the user status. Please try again.";
}

export default function UserStatusDialog({
  user,
  linkedEmployee,
  onClose,
  onSuccess,
}: UserStatusDialogProps) {
  const queryClient = useQueryClient();
  const nextIsActive = !user.isActive;

  const statusMutation = useMutation({
    mutationFn: () => updateUserStatus(user.id, nextIsActive),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: usersQueryKey,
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
            {nextIsActive ? "Activate user?" : "Deactivate user?"}
          </DialogTitle>
          <DialogDescription>
            {nextIsActive
              ? "The user account will be marked active. Sign-in also depends on the linked employee record."
              : "The user account will be marked inactive. This does not delete the user account or change the employee record."}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <p className="font-medium">{user.userName}</p>
          <p className="mt-1 text-sm text-muted-foreground">{user.email}</p>
          {linkedEmployee && (
            <p className="mt-3 text-sm text-muted-foreground">
              Linked employee: {linkedEmployee.employeeNumber} —{" "}
              {linkedEmployee.lastName}, {linkedEmployee.firstName}
            </p>
          )}
        </div>

        {nextIsActive && linkedEmployee && !linkedEmployee.isActive && (
          <div
            role="note"
            className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300"
          >
            The linked employee is inactive. Activating this user account will
            not restore sign-in access until the employee is also reactivated.
          </div>
        )}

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
                ? "Activate user"
                : "Deactivate user"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
