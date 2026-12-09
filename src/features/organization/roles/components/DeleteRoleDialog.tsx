import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { deleteRole } from "@/features/organization/roles/api/role-api";
import { rolesQueryKey } from "@/features/organization/roles/hooks/use-roles";
import type { Role } from "@/features/organization/roles/types/role";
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

type DeleteRoleDialogProps = {
  role: Role;
  onClose: () => void;
  onSuccess: (role: Role) => void;
};

function getDeleteErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 404) {
      return "This role could not be found. It may have already been removed.";
    }

    if (error.status === 403) {
      return "You do not have permission to delete roles.";
    }

    if (error.status === 409) {
      return error.message;
    }

    return error.message;
  }

  return "Unable to delete the role. Please try again.";
}

export default function DeleteRoleDialog({
  role,
  onClose,
  onSuccess,
}: DeleteRoleDialogProps) {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: () => deleteRole(role.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: rolesQueryKey });
      onSuccess(role);
    },
  });

  return (
    <Dialog
      open
      disablePointerDismissal={deleteMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !deleteMutation.isPending) {
          onClose();
        }
      }}
    >
      <DialogContent
        className="max-w-md"
        showCloseButton={!deleteMutation.isPending}
      >
        <DialogHeader>
          <DialogTitle>Delete role?</DialogTitle>
          <DialogDescription>
            This permanently removes the role and its permission assignments.
            This action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <p className="font-medium">{role.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {role.description || "No description provided."}
          </p>
        </div>

        <p className="text-sm text-muted-foreground">
          Roles that are assigned to users cannot be deleted.
        </p>

        {deleteMutation.isError && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{getDeleteErrorMessage(deleteMutation.error)}</span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={deleteMutation.isPending}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => deleteMutation.mutate()}
            disabled={deleteMutation.isPending}
            className="h-10 px-4"
          >
            {deleteMutation.isPending ? "Deleting..." : "Delete role"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
