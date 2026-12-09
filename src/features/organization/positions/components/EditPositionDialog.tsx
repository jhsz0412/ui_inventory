import { LoaderCircle } from "lucide-react";

import PositionForm from "@/features/organization/positions/components/PositionForm";
import { usePosition } from "@/features/organization/positions/hooks/use-positions";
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

type EditPositionDialogProps = {
  positionId: string;
  onClose: () => void;
  onSuccess: () => void;
};

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This position could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return "You do not have permission to view this position.";
    }

    return error.message;
  }

  return "Unable to load the position details. Please try again.";
}

export default function EditPositionDialog({
  positionId,
  onClose,
  onSuccess,
}: EditPositionDialogProps) {
  const positionQuery = usePosition(positionId);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit position</DialogTitle>
          <DialogDescription>
            Update the position code or name. Both fields are required.
          </DialogDescription>
        </DialogHeader>

        {positionQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading position details...
          </div>
        ) : positionQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load position details</p>
            <p className="text-sm text-muted-foreground">
              {getLoadErrorMessage(positionQuery.error)}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void positionQuery.refetch()}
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
        ) : positionQuery.data ? (
          <PositionForm
            key={positionQuery.data.id}
            position={positionQuery.data}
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
