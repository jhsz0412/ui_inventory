import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { deleteUnitOfMeasure } from "@/features/inventory/api/inventory-api";
import { unitsOfMeasureQueryKey } from "@/features/inventory/hooks/use-units-of-measure";
import type { UnitOfMeasure } from "@/features/inventory/types/unit-of-measure";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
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

type DeleteUnitOfMeasureDialogProps = {
  unit: UnitOfMeasure;
  onClose: () => void;
  onSuccess: () => void;
};

export default function DeleteUnitOfMeasureDialog({
  unit,
  onClose,
  onSuccess,
}: DeleteUnitOfMeasureDialogProps) {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: () => deleteUnitOfMeasure(unit.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: unitsOfMeasureQueryKey,
      });

      onSuccess();
    },
  });

  const deleteError = deleteMutation.isError
    ? getInventoryErrorMessage(
        deleteMutation.error,
        "Unable to delete the unit of measure.",
      )
    : "";

  const isConflict =
    deleteMutation.error instanceof ApiError &&
    deleteMutation.error.status === 409;

  return (
    <Dialog
      open
      disablePointerDismissal={deleteMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !deleteMutation.isPending) {
          onClose();
        }
      }}
    >
      <DialogContent showCloseButton={!deleteMutation.isPending}>
        <DialogHeader>
          <DialogTitle>Delete unit of measure?</DialogTitle>
          <DialogDescription>
            This permanently removes the unit of measure. Units that are already
            used by inventory items cannot be deleted.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">
            {unit.code} — {unit.name}
          </p>
          <p className="mt-1 text-muted-foreground">
            {unit.isActive ? "Active" : "Inactive"}
          </p>
        </div>

        {deleteError && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium">
                {isConflict ? "Deletion blocked" : "Unable to delete unit"}
              </p>
              <p className="mt-1">{deleteError}</p>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={deleteMutation.isPending}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => deleteMutation.mutate()}
            disabled={deleteMutation.isPending}
            className="h-10 px-4"
          >
            {deleteMutation.isPending ? "Deleting..." : "Delete unit"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
