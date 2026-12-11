import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

import { useWarehouse } from "@/features/inventory/hooks/use-warehouses";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type WarehouseDetailsDialogProps = {
  warehouseId: string;
  onClose: () => void;
};

function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-border py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium">{value}</dd>
    </div>
  );
}

export default function WarehouseDetailsDialog({
  warehouseId,
  onClose,
}: WarehouseDetailsDialogProps) {
  const warehouseQuery = useWarehouse(warehouseId);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Warehouse details</DialogTitle>
          <DialogDescription>
            Review the warehouse code, name, description, status, and creation
            date.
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
            <Button
              type="button"
              variant="outline"
              onClick={() => void warehouseQuery.refetch()}
              className="h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : warehouseQuery.data ? (
          <div>
            <dl>
              <DetailRow label="Warehouse code" value={warehouseQuery.data.code} />
              <DetailRow label="Warehouse name" value={warehouseQuery.data.name} />
              <DetailRow
                label="Status"
                value={<StatusBadge isActive={warehouseQuery.data.isActive} />}
              />
              <DetailRow
                label="Created date"
                value={formatDateTime(warehouseQuery.data.createdAtUtc)}
              />
            </dl>

            <div className="mt-4 rounded-md border border-border bg-muted/40 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Description
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm">
                {warehouseQuery.data.description || "No description provided."}
              </p>
            </div>

            {!warehouseQuery.data.isActive && (
              <p className="mt-4 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
                This warehouse is inactive. Activate it to allow new storage
                locations and inventory activity.
              </p>
            )}
          </div>
        ) : null}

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
      </DialogContent>
    </Dialog>
  );
}
