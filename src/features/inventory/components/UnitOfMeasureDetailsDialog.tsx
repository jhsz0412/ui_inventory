import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

import { useUnitOfMeasure } from "@/features/inventory/hooks/use-units-of-measure";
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

type UnitOfMeasureDetailsDialogProps = {
  unitId: string;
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

export default function UnitOfMeasureDetailsDialog({
  unitId,
  onClose,
}: UnitOfMeasureDetailsDialogProps) {
  const unitQuery = useUnitOfMeasure(unitId);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Unit of measure details</DialogTitle>
          <DialogDescription>
            Review the unit code, name, and current status.
          </DialogDescription>
        </DialogHeader>

        {unitQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading unit of measure...
          </div>
        ) : unitQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load the unit of measure</p>
            <p className="text-sm text-muted-foreground">
              {getInventoryErrorMessage(
                unitQuery.error,
                "An unexpected error occurred.",
              )}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void unitQuery.refetch()}
              className="h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : unitQuery.data ? (
          <div>
            <dl>
              <DetailRow label="Code" value={unitQuery.data.code} />
              <DetailRow label="Name" value={unitQuery.data.name} />
              <DetailRow
                label="Status"
                value={<StatusBadge isActive={unitQuery.data.isActive} />}
              />
            </dl>

            <p className="mt-4 rounded-md border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              Units of measure can be used by multiple inventory items. The
              code is permanent, while the name can be updated at any time.
            </p>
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
