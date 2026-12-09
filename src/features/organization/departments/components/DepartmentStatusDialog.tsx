import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { updateDepartmentStatus } from "@/features/organization/departments/api/department-api";
import { departmentsQueryKey } from "@/features/organization/departments/hooks/use-departments";
import type { Department } from "@/features/organization/departments/types/department";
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

type DepartmentStatusDialogProps = {
  department: Department;
  onClose: () => void;
  onSuccess: (isActive: boolean) => void;
};

function getStatusErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This department could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return "You do not have permission to change department status.";
    }

    return error.message;
  }

  return "Unable to update the department status. Please try again.";
}

export default function DepartmentStatusDialog({
  department,
  onClose,
  onSuccess,
}: DepartmentStatusDialogProps) {
  const queryClient = useQueryClient();
  const nextIsActive = !department.isActive;

  const statusMutation = useMutation({
    mutationFn: () => updateDepartmentStatus(department.id, nextIsActive),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: departmentsQueryKey,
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
            {nextIsActive ? "Activate department?" : "Deactivate department?"}
          </DialogTitle>
          <DialogDescription>
            {nextIsActive
              ? "The department will be marked active and can be selected for new employee assignments."
              : "The department will be marked inactive. This does not delete the department or change existing employee assignments."}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <p className="font-medium">{department.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {department.code}
          </p>
        </div>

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
                ? "Activate department"
                : "Deactivate department"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
