import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { setStorageLocationStatus } from "@/features/inventory/api/inventory-api";
import { storageLocationsQueryKey } from "@/features/inventory/hooks/use-storage-locations";
import type { StorageLocation } from "@/features/inventory/types/storage-location";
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

type StorageLocationStatusDialogProps = {
  location: StorageLocation;
  warehouses: Warehouse[];
  onClose: () => void;
  onSuccess: (isActive: boolean) => void;
};

export default function StorageLocationStatusDialog({
  location,
  warehouses,
  onClose,
  onSuccess,
}: StorageLocationStatusDialogProps) {
  const queryClient = useQueryClient();
  const nextIsActive = !location.isActive;

  const warehouse = warehouses.find(
    (entry) => entry.id === location.warehouseId,
  );

  const parentWarehouseInactive =
    nextIsActive && warehouse !== undefined && !warehouse.isActive;

  const statusMutation = useMutation({
    mutationFn: () =>
      setStorageLocationStatus(location.id, { isActive: nextIsActive }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: storageLocationsQueryKey,
      });

      onSuccess(nextIsActive);
    },
  });

  const statusError = statusMutation.isError
    ? getInventoryErrorMessage(
        statusMutation.error,
        "Unable to update the storage location status.",
      )
    : "";

  const isNotFound =
    statusMutation.error instanceof ApiError &&
    statusMutation.error.status === 404;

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
      <DialogContent showCloseButton={!statusMutation.isPending}>
        <DialogHeader>
          <DialogTitle>
            {nextIsActive
              ? "Activate storage location?"
              : "Deactivate storage location?"}
          </DialogTitle>
          <DialogDescription>
            {nextIsActive
              ? "The storage location will be marked active and can be used for new inventory activity."
              : "The storage location will be marked inactive. Stock balances and transaction history are not deleted."}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">
            {location.code} — {location.name}
          </p>
          <p className="mt-1 text-muted-foreground">
            {warehouse
              ? `Warehouse: ${warehouse.code} — ${warehouse.name}`
              : "Warehouse: Unknown"}
          </p>
          <p className="mt-1 text-muted-foreground">
            Current status: {location.isActive ? "Active" : "Inactive"}
          </p>
        </div>

        {parentWarehouseInactive && (
          <div className="flex gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <div>
              <p className="font-medium">Parent warehouse is inactive</p>
              <p className="mt-1">
                Activate the warehouse {warehouse.code} — {warehouse.name}{" "}
                before activating this storage location.
              </p>
            </div>
          </div>
        )}

        {statusError && (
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
                {isNotFound
                  ? "Storage location not found"
                  : "Unable to update status"}
              </p>
              <p className="mt-1">{statusError}</p>
            </div>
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
            disabled={statusMutation.isPending || parentWarehouseInactive}
            className="h-10 px-4"
          >
            {statusMutation.isPending
              ? "Updating..."
              : nextIsActive
                ? "Activate location"
                : "Deactivate location"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
