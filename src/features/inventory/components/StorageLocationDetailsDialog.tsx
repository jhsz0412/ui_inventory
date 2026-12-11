import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

import { useStorageLocation } from "@/features/inventory/hooks/use-storage-locations";
import type { Warehouse } from "@/features/inventory/types/warehouse";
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

type StorageLocationDetailsDialogProps = {
  locationId: string;
  warehouses: Warehouse[];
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

export default function StorageLocationDetailsDialog({
  locationId,
  warehouses,
  onClose,
}: StorageLocationDetailsDialogProps) {
  const locationQuery = useStorageLocation(locationId);

  const warehouse = locationQuery.data
    ? warehouses.find(
        (entry) => entry.id === locationQuery.data.warehouseId,
      )
    : undefined;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Storage location details</DialogTitle>
          <DialogDescription>
            Review the location code, name, warehouse, description, status, and
            creation date.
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
            <Button
              type="button"
              variant="outline"
              onClick={() => void locationQuery.refetch()}
              className="h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : locationQuery.data ? (
          <div>
            <dl>
              <DetailRow
                label="Location code"
                value={locationQuery.data.code}
              />
              <DetailRow
                label="Location name"
                value={locationQuery.data.name}
              />
              <DetailRow
                label="Warehouse"
                value={
                  warehouse
                    ? `${warehouse.code} — ${warehouse.name}`
                    : "Unknown warehouse"
                }
              />
              <DetailRow
                label="Status"
                value={<StatusBadge isActive={locationQuery.data.isActive} />}
              />
              <DetailRow
                label="Created date"
                value={formatDateTime(locationQuery.data.createdAtUtc)}
              />
            </dl>

            <div className="mt-4 rounded-md border border-border bg-muted/40 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Description
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm">
                {locationQuery.data.description || "No description provided."}
              </p>
            </div>

            {!locationQuery.data.isActive && (
              <p className="mt-4 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
                This storage location is inactive. Activate it to allow new
                inventory activity.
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
