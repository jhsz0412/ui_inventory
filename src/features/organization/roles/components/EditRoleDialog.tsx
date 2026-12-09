import { LoaderCircle } from "lucide-react";

import RoleForm from "@/features/organization/roles/components/RoleForm";
import { useRole } from "@/features/organization/roles/hooks/use-roles";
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

type EditRoleDialogProps = {
  roleId: string;
  onClose: () => void;
  onSuccess: () => void;
};

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 404) {
      return "This role could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return "You do not have permission to view this role.";
    }

    return error.message;
  }

  return "Unable to load the role details. Please try again.";
}

export default function EditRoleDialog({
  roleId,
  onClose,
  onSuccess,
}: EditRoleDialogProps) {
  const roleQuery = useRole(roleId);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit role</DialogTitle>
          <DialogDescription>
            Update the role name and description.
          </DialogDescription>
        </DialogHeader>

        {roleQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading role details...
          </div>
        ) : roleQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load role details</p>
            <p className="text-sm text-muted-foreground">
              {getLoadErrorMessage(roleQuery.error)}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void roleQuery.refetch()}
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
        ) : roleQuery.data ? (
          <RoleForm
            key={roleQuery.data.id}
            role={roleQuery.data}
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
