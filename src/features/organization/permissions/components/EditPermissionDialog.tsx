import { LoaderCircle } from "lucide-react";

import PermissionForm from "@/features/organization/permissions/components/PermissionForm";
import { usePermission } from "@/features/organization/permissions/hooks/use-permissions";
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

type EditPermissionDialogProps = {
  permissionId: string;
  onClose: () => void;
  onSuccess: () => void;
};

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 404) {
      return "This permission could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return "You do not have permission to view this permission.";
    }

    return error.message;
  }

  return "Unable to load the permission details. Please try again.";
}

export default function EditPermissionDialog({
  permissionId,
  onClose,
  onSuccess,
}: EditPermissionDialogProps) {
  const permissionQuery = usePermission(permissionId);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit permission</DialogTitle>
          <DialogDescription>
            Update the permission code, name, and description.
          </DialogDescription>
        </DialogHeader>

        {permissionQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading permission details...
          </div>
        ) : permissionQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load permission details</p>
            <p className="text-sm text-muted-foreground">
              {getLoadErrorMessage(permissionQuery.error)}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void permissionQuery.refetch()}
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
        ) : permissionQuery.data ? (
          <PermissionForm
            key={permissionQuery.data.id}
            permission={permissionQuery.data}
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
