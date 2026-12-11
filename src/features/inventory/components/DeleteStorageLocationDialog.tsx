import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { deleteStorageLocation } from "@/features/inventory/api/inventory-api";
import { storageLocationsQueryKey } from "@/features/inventory/hooks/use-storage-locations";
import type { StorageLocation } from "@/features/inventory/types/storage-location";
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

type DeleteStorageLocationDialogProps = {
  location: StorageLocation;
  onClose: () => void;
  onSuccess: () => void;
};

export default function DeleteStorageLocationDialog({
  location,
  onClose,
  onSuccess,
}: DeleteStorageLocationDialogProps) {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: () => deleteStorageLocation(location.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: storageLocationsQueryKey,
      });

      onSuccess();
    },
  });

  const errorStatus =
    deleteMutation.error instanceof ApiError
      ? deleteMutation.error.status
      : undefined;

  const backendMessage =
    deleteMutation.isError && errorStatus === 409
      ? getInventoryErrorMessage(
          deleteMutation.error,
          "This storage location is still referenced.",
        )
      : "";

  const deleteError = deleteMutation.isError
    ? errorStatus === 409
      ? `${backendMessage} Deactivate the storage location instead, or remove its stock balances and transaction history first.`
      : errorStatus === 404
        ? "This storage location could not be found. It may have already been removed."
        : errorStatus === 405
          ? "Permanent storage location deletion is not available on this server. Deactivate the location instead."
          : getInventoryErrorMessage(
              deleteMutation.error,
              "Unable to delete the storage location.",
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
          <DialogTitle>Permanently delete storage location?</DialogTitle>
          <DialogDescription>
            This action cannot be undone. Locations with stock balances or
            transaction history cannot be deleted.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">
            {location.code} — {location.name}
          </p>
          <p className="mt-1 text-muted-foreground">
            {location.description || "No description provided."}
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
                  : "Unable to delete location"}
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
            {deleteMutation.isPending ? "Deleting..." : "Delete location"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
