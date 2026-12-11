import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { setWarehouseStatus } from "@/features/inventory/api/inventory-api";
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

type WarehouseStatusDialogProps = {
  warehouse: Warehouse;
  onClose: () => void;
  onSuccess: (isActive: boolean) => void;
};

export default function WarehouseStatusDialog({
  warehouse,
  onClose,
  onSuccess,
}: WarehouseStatusDialogProps) {
  const queryClient = useQueryClient();
  const nextIsActive = !warehouse.isActive;

  const statusMutation = useMutation({
    mutationFn: () =>
      setWarehouseStatus(warehouse.id, { isActive: nextIsActive }),
    onSuccess: async (updatedWarehouse) => {
      queryClient.setQueryData<Warehouse[]>(warehousesQueryKey, (current) =>
        current?.map((entry) =>
          entry.id === updatedWarehouse.id ? updatedWarehouse : entry,
        ),
      );

      await queryClient.invalidateQueries({
        queryKey: warehousesQueryKey,
      });

      onSuccess(nextIsActive);
    },
  });

  const statusError = statusMutation.isError
    ? getInventoryErrorMessage(
        statusMutation.error,
        "Unable to update the warehouse status.",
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
            {nextIsActive ? "Activate warehouse?" : "Deactivate warehouse?"}
          </DialogTitle>
          <DialogDescription>
            {nextIsActive
              ? "The warehouse will be marked active and can be selected for new storage locations and inventory activity."
              : "The warehouse will be marked inactive. Existing storage locations and stock records are not deleted."}
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">
            {warehouse.code} — {warehouse.name}
          </p>
          <p className="mt-1 text-muted-foreground">
            Current status: {warehouse.isActive ? "Active" : "Inactive"}
          </p>
        </div>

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
                {isNotFound ? "Warehouse not found" : "Unable to update status"}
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
            disabled={statusMutation.isPending}
            className="h-10 px-4"
          >
            {statusMutation.isPending
              ? "Updating..."
              : nextIsActive
                ? "Activate warehouse"
                : "Deactivate warehouse"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
