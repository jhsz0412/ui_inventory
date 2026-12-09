import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { deletePermission } from "@/features/organization/permissions/api/permission-api";
import { permissionsQueryKey } from "@/features/organization/permissions/hooks/use-permissions";
import type { Permission } from "@/features/organization/permissions/types/permission";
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

type DeletePermissionDialogProps = {
  permission: Permission;
  onClose: () => void;
  onSuccess: (permission: Permission) => void;
};

function getDeleteErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 404) {
      return "This permission could not be found. It may have already been removed.";
    }

    if (error.status === 403) {
      return "You do not have permission to delete permissions.";
    }

    if (error.status === 409) {
      return error.message;
    }

    return error.message;
  }

  return "Unable to delete the permission. Please try again.";
}

export default function DeletePermissionDialog({
  permission,
  onClose,
  onSuccess,
}: DeletePermissionDialogProps) {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: () => deletePermission(permission.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: permissionsQueryKey,
      });
      onSuccess(permission);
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
          <DialogTitle>Delete permission?</DialogTitle>
          <DialogDescription>
            This permanently removes the permission from the catalog. This
            action cannot be undone.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <p className="font-mono text-xs text-muted-foreground">
            {permission.code}
          </p>
          <p className="mt-1 font-medium">{permission.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {permission.description || "No description provided."}
          </p>
        </div>

        <p className="text-sm text-muted-foreground">
          Permissions that are assigned to roles cannot be deleted.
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
            {deleteMutation.isPending
              ? "Deleting..."
              : "Delete permission"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
