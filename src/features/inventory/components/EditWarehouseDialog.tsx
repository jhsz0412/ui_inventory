import { LoaderCircle } from "lucide-react";

import WarehouseForm from "@/features/inventory/components/WarehouseForm";
import { useWarehouse } from "@/features/inventory/hooks/use-warehouses";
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

type EditWarehouseDialogProps = {
  warehouseId: string;
  onClose: () => void;
  onSuccess: () => void;
};

export default function EditWarehouseDialog({
  warehouseId,
  onClose,
  onSuccess,
}: EditWarehouseDialogProps) {
  const warehouseQuery = useWarehouse(warehouseId);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit warehouse</DialogTitle>
          <DialogDescription>
            Update the warehouse name and description. The warehouse code
            cannot be changed after creation.
          </DialogDescription>
        </DialogHeader>

        {warehouseQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading warehouse...
          </div>
        ) : warehouseQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load the warehouse</p>
            <p className="text-sm text-muted-foreground">
              {getInventoryErrorMessage(
                warehouseQuery.error,
                "An unexpected error occurred.",
              )}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void warehouseQuery.refetch()}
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
        ) : warehouseQuery.data ? (
          <WarehouseForm
            key={warehouseQuery.data.id}
            warehouse={warehouseQuery.data}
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
