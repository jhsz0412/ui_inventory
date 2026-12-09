import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { updateEmployeeStatus } from "@/features/organization/employees/api/employee-api";
import { employeesQueryKey } from "@/features/organization/employees/hooks/use-employees";
import type { Employee } from "@/features/organization/employees/types/employee";
import { getEmployeeDisplayName } from "@/features/organization/employees/utils/employee-utils";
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

type EmployeeStatusDialogProps = {
  employee: Employee;
  onClose: () => void;
  onSuccess: (isActive: boolean) => void;
};

function getStatusErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This employee could not be found. It may have been removed.";
    }

    return error.message;
  }

  return "Unable to update the employee status. Please try again.";
}

export default function EmployeeStatusDialog({
  employee,
  onClose,
  onSuccess,
}: EmployeeStatusDialogProps) {
  const queryClient = useQueryClient();
  const nextIsActive = !employee.isActive;
  const displayName = getEmployeeDisplayName(employee);

  const statusMutation = useMutation({
    mutationFn: () => updateEmployeeStatus(employee.id, nextIsActive),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: employeesQueryKey,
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
            {nextIsActive ? "Activate employee?" : "Deactivate employee?"}
          </DialogTitle>
          <DialogDescription>
            {nextIsActive
              ? "The employee will be marked active and can be used in new assignments."
              : "The employee will be marked inactive. This does not delete the employee record."}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <p className="font-medium">{displayName}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {employee.employeeNumber}
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            {nextIsActive
              ? "Activating this record does not create or reactivate a login account."
              : "Deactivating this record does not affect any separate login account."}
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
                ? "Activate employee"
                : "Deactivate employee"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
