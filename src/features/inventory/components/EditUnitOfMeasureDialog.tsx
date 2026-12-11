import { LoaderCircle } from "lucide-react";

import UnitOfMeasureForm from "@/features/inventory/components/UnitOfMeasureForm";
import { useUnitOfMeasure } from "@/features/inventory/hooks/use-units-of-measure";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type EditUnitOfMeasureDialogProps = {
  unitId: string;
  onClose: () => void;
  onSuccess: () => void;
};

export default function EditUnitOfMeasureDialog({
  unitId,
  onClose,
  onSuccess,
}: EditUnitOfMeasureDialogProps) {
  const unitQuery = useUnitOfMeasure(unitId);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit unit of measure</DialogTitle>
          <DialogDescription>
            Update the unit name. The unit code cannot be changed after
            creation.
          </DialogDescription>
        </DialogHeader>

        {unitQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading unit of measure...
          </div>
        ) : unitQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load the unit of measure</p>
            <p className="text-sm text-muted-foreground">
              {getInventoryErrorMessage(
                unitQuery.error,
                "An unexpected error occurred.",
              )}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void unitQuery.refetch()}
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
        ) : unitQuery.data ? (
          <UnitOfMeasureForm
            key={unitQuery.data.id}
            unit={unitQuery.data}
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
