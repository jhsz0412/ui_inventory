import { LoaderCircle } from "lucide-react";

import EmployeeForm from "@/features/organization/employees/components/EmployeeForm";
import { useEmployee } from "@/features/organization/employees/hooks/use-employees";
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

type EditEmployeeDialogProps = {
  employeeId: string;
  onClose: () => void;
  onSuccess: () => void;
};

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This employee could not be found. It may have been removed.";
    }

    return error.message;
  }

  return "Unable to load the employee details. Please try again.";
}

export default function EditEmployeeDialog({
  employeeId,
  onClose,
  onSuccess,
}: EditEmployeeDialogProps) {
  const employeeQuery = useEmployee(employeeId);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Edit employee</DialogTitle>
          <DialogDescription>
            Update the employee record. The employee number cannot be changed.
          </DialogDescription>
        </DialogHeader>

        {employeeQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading employee details...
          </div>
        ) : employeeQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load employee details</p>
            <p className="text-sm text-muted-foreground">
              {getLoadErrorMessage(employeeQuery.error)}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void employeeQuery.refetch()}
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
        ) : employeeQuery.data ? (
          <EmployeeForm
            key={employeeQuery.data.id}
            employee={employeeQuery.data}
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
