import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, TriangleAlert } from "lucide-react";

import { updateEmployeeStatus } from "@/features/organization/employees/api/employee-api";
import { employeesQueryKey } from "@/features/organization/employees/hooks/use-employees";
import type { Employee } from "@/features/organization/employees/types/employee";
import type { User } from "@/features/organization/users/types/user";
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
  linkedUser?: User | null;
  accountInfoUnavailable?: boolean;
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
  linkedUser,
  accountInfoUnavailable = false,
  onClose,
  onSuccess,
}: EmployeeStatusDialogProps) {
  const queryClient = useQueryClient();
  const nextIsActive = !employee.isActive;
  const displayName = getEmployeeDisplayName(employee);
  const hasLinkedAccount = Boolean(linkedUser);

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
              : "The employee will be marked inactive. This does not delete the employee record or the linked user account."}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <p className="font-medium">{displayName}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {employee.employeeNumber}
          </p>
        </div>

        {!nextIsActive && (
          <div
            role="note"
            className="flex gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300"
          >
            <TriangleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium">
                {hasLinkedAccount
                  ? "The linked user will lose system access."
                  : accountInfoUnavailable
                    ? "Linked account access will be blocked."
                    : "No linked user account is affected."}
              </p>
              <p className="mt-1 text-xs">
                {hasLinkedAccount
                  ? `The user account for ${linkedUser?.userName} remains ${
                      linkedUser?.isActive ? "active" : "inactive"
                    }, but it will be unable to sign in while this employee is inactive. User roles and permissions are not changed.`
                  : accountInfoUnavailable
                    ? "Account information could not be loaded. If this employee has a linked user account, that account will be unable to sign in while the employee is inactive."
                    : "This employee does not have a linked user account. Deactivating the employee does not affect any system login."}
              </p>
            </div>
          </div>
        )}

        {nextIsActive && (
          <div className="rounded-lg border border-border bg-background p-3 text-sm text-muted-foreground">
            {hasLinkedAccount
              ? linkedUser?.isActive
                ? "The linked user account is active. Activating the employee will make the account eligible to sign in again."
                : "The linked user account is inactive. Reactivating the employee does not reactivate the user account; activate both records to restore access."
              : accountInfoUnavailable
                ? "Account information could not be loaded. Activating this employee does not create or reactivate a user account."
                : "Activating this employee does not create or reactivate a user account."}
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
                ? "Activate employee"
                : "Deactivate employee"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
