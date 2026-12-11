import { LoaderCircle } from "lucide-react";

import StorageLocationForm from "@/features/inventory/components/StorageLocationForm";
import { useStorageLocation } from "@/features/inventory/hooks/use-storage-locations";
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

type EditStorageLocationDialogProps = {
  locationId: string;
  onClose: () => void;
  onSuccess: () => void;
};

export default function EditStorageLocationDialog({
  locationId,
  onClose,
  onSuccess,
}: EditStorageLocationDialogProps) {
  const locationQuery = useStorageLocation(locationId);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit storage location</DialogTitle>
          <DialogDescription>
            Update the location name and description. The warehouse and code
            cannot be changed after creation.
          </DialogDescription>
        </DialogHeader>

        {locationQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading storage location...
          </div>
        ) : locationQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load the storage location</p>
            <p className="text-sm text-muted-foreground">
              {getInventoryErrorMessage(
                locationQuery.error,
                "An unexpected error occurred.",
              )}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void locationQuery.refetch()}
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
        ) : locationQuery.data ? (
          <StorageLocationForm
            key={locationQuery.data.id}
            location={locationQuery.data}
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
