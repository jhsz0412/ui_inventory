import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { deleteWarehouse } from "@/features/inventory/api/inventory-api";
import { warehousesQueryKey } from "@/features/inventory/hooks/use-warehouses";
import type { Warehouse } from "@/features/inventory/types/warehouse";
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

type DeleteWarehouseDialogProps = {
  warehouse: Warehouse;
  onClose: () => void;
  onSuccess: () => void;
};

export default function DeleteWarehouseDialog({
  warehouse,
  onClose,
  onSuccess,
}: DeleteWarehouseDialogProps) {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: () => deleteWarehouse(warehouse.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: warehousesQueryKey,
      });

      onSuccess();
    },
  });

  const errorStatus =
    deleteMutation.error instanceof ApiError
      ? deleteMutation.error.status
      : undefined;

  const deleteError = deleteMutation.isError
    ? errorStatus === 409
      ? "This warehouse cannot be deleted because it still contains storage locations. Deactivate the warehouse instead, or remove its storage locations first."
      : errorStatus === 404
        ? "This warehouse could not be found. It may have already been removed."
        : errorStatus === 405
          ? "Permanent warehouse deletion is not available on this server. Deactivate the warehouse instead."
          : getInventoryErrorMessage(
              deleteMutation.error,
              "Unable to delete the warehouse.",
            )
    : "";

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
          <DialogTitle>Permanently delete warehouse?</DialogTitle>
          <DialogDescription>
            This action cannot be undone. Warehouses that still contain storage
            locations cannot be deleted.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">
            {warehouse.code} — {warehouse.name}
          </p>
          <p className="mt-1 text-muted-foreground">
            {warehouse.description || "No description provided."}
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
                {errorStatus === 409
                  ? "Deletion blocked"
                  : "Unable to delete warehouse"}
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
            {deleteMutation.isPending ? "Deleting..." : "Delete warehouse"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
