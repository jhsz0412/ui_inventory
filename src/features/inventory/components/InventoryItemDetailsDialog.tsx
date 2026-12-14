import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

import { useInventoryItem } from "@/features/inventory/hooks/use-inventory-items";
import type { InventoryCategory } from "@/features/inventory/types/inventory-category";
import type { UnitOfMeasure } from "@/features/inventory/types/unit-of-measure";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type InventoryItemDetailsDialogProps = {
  itemId: string;
  categories: InventoryCategory[];
  units: UnitOfMeasure[];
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

export default function InventoryItemDetailsDialog({
  itemId,
  categories,
  units,
  onClose,
}: InventoryItemDetailsDialogProps) {
  const itemQuery = useInventoryItem(itemId);

  const category = itemQuery.data
    ? categories.find((entry) => entry.id === itemQuery.data.categoryId)
    : undefined;
  const unit = itemQuery.data
    ? units.find((entry) => entry.id === itemQuery.data.unitOfMeasureId)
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
          <DialogTitle>Inventory item details</DialogTitle>
          <DialogDescription>
            Review the item code, classification, stock settings, and status.
          </DialogDescription>
        </DialogHeader>

        {itemQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading inventory item...
          </div>
        ) : itemQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load the inventory item</p>
            <p className="text-sm text-muted-foreground">
              {getInventoryErrorMessage(
                itemQuery.error,
                "An unexpected error occurred.",
              )}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void itemQuery.refetch()}
              className="h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : itemQuery.data ? (
          <div>
            <dl>
              <DetailRow label="Item code" value={itemQuery.data.itemCode} />
              <DetailRow
                label="Stock number"
                value={itemQuery.data.stockNumber}
              />
              <DetailRow label="Name" value={itemQuery.data.name} />
              <DetailRow
                label="Category"
                value={
                  category
                    ? `${category.code} — ${category.name}`
                    : "Unknown category"
                }
              />
              <DetailRow
                label="Unit of measure"
                value={
                  unit ? `${unit.code} — ${unit.name}` : "Unknown unit"
                }
              />
              <DetailRow
                label="Reorder level"
                value={itemQuery.data.reorderLevel}
              />
              <DetailRow
                label="Status"
                value={<StatusBadge isActive={itemQuery.data.isActive} />}
              />
            </dl>

            <div className="mt-4 rounded-md border border-border bg-muted/40 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Description
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm">
                {itemQuery.data.description || "No description provided."}
              </p>
            </div>

            {!itemQuery.data.isActive && (
              <p className="mt-4 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
                This item is inactive. Restore it to make it available for new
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
