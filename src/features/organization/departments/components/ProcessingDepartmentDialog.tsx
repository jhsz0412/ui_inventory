import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { setDepartmentProcessing } from "@/features/organization/departments/api/department-api";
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

type ProcessingDepartmentDialogProps = {
  department: Department;
  onClose: () => void;
  onSuccess: (isProcessingDepartment: boolean) => void;
};

function getProcessingErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This department could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return "Only the System Administrator can configure the processing department.";
    }

    return error.message;
  }

  return "Unable to update the processing department. Please try again.";
}

export default function ProcessingDepartmentDialog({
  department,
  onClose,
  onSuccess,
}: ProcessingDepartmentDialogProps) {
  const queryClient = useQueryClient();
  const nextIsProcessing = !department.isProcessingDepartment;

  const processingMutation = useMutation({
    mutationFn: () =>
      setDepartmentProcessing(department.id, nextIsProcessing),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: departmentsQueryKey,
      });

      onSuccess(nextIsProcessing);
    },
  });

  return (
    <Dialog
      open
      disablePointerDismissal={processingMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !processingMutation.isPending) {
          onClose();
        }
      }}
    >
      <DialogContent showCloseButton={!processingMutation.isPending}>
        <DialogHeader>
          <DialogTitle>
            {nextIsProcessing
              ? "Set as processing department?"
              : "Remove processing designation?"}
          </DialogTitle>
          <DialogDescription>
            {nextIsProcessing
              ? "Only one department can be designated as the central processing department. The current designated department, if any, will be cleared."
              : "Employees of this department will no longer be able to accept and process requisitions from other departments."}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <p className="font-medium">{department.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {department.code}
          </p>
        </div>

        {processingMutation.isError && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{getProcessingErrorMessage(processingMutation.error)}</span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={processingMutation.isPending}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={nextIsProcessing ? "default" : "destructive"}
            onClick={() => processingMutation.mutate()}
            disabled={processingMutation.isPending}
            className="h-10 px-4"
          >
            {processingMutation.isPending
              ? "Updating..."
              : nextIsProcessing
                ? "Set as processing department"
                : "Remove processing designation"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
