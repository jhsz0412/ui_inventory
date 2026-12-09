import { LoaderCircle } from "lucide-react";

import DepartmentForm from "@/features/organization/departments/components/DepartmentForm";
import { useDepartment } from "@/features/organization/departments/hooks/use-departments";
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

type EditDepartmentDialogProps = {
  departmentId: string;
  onClose: () => void;
  onSuccess: () => void;
};

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This department could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return "You do not have permission to view this department.";
    }

    return error.message;
  }

  return "Unable to load the department details. Please try again.";
}

export default function EditDepartmentDialog({
  departmentId,
  onClose,
  onSuccess,
}: EditDepartmentDialogProps) {
  const departmentQuery = useDepartment(departmentId);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit department</DialogTitle>
          <DialogDescription>
            Update the department code or name. Both fields are required.
          </DialogDescription>
        </DialogHeader>

        {departmentQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading department details...
          </div>
        ) : departmentQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load department details</p>
            <p className="text-sm text-muted-foreground">
              {getLoadErrorMessage(departmentQuery.error)}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void departmentQuery.refetch()}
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
        ) : departmentQuery.data ? (
          <DepartmentForm
            key={departmentQuery.data.id}
            department={departmentQuery.data}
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
