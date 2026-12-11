import type { ReactNode } from "react";
import { LoaderCircle } from "lucide-react";

import { useInventoryCategory } from "@/features/inventory/hooks/use-inventory-categories";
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

type InventoryCategoryDetailsDialogProps = {
  categoryId: string;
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

export default function InventoryCategoryDetailsDialog({
  categoryId,
  onClose,
}: InventoryCategoryDetailsDialogProps) {
  const categoryQuery = useInventoryCategory(categoryId);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Category details</DialogTitle>
          <DialogDescription>
            Review the category code, name, description, and status.
          </DialogDescription>
        </DialogHeader>

        {categoryQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading category...
          </div>
        ) : categoryQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load the category</p>
            <p className="text-sm text-muted-foreground">
              {getInventoryErrorMessage(
                categoryQuery.error,
                "An unexpected error occurred.",
              )}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void categoryQuery.refetch()}
              className="h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : categoryQuery.data ? (
          <div>
            <dl>
              <DetailRow label="Code" value={categoryQuery.data.code} />
              <DetailRow label="Name" value={categoryQuery.data.name} />
              <DetailRow
                label="Status"
                value={<StatusBadge isActive={categoryQuery.data.isActive} />}
              />
            </dl>

            <div className="mt-4 rounded-md border border-border bg-muted/40 p-3">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                Description
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm">
                {categoryQuery.data.description || "No description provided."}
              </p>
            </div>

            <p className="mt-4 text-xs text-muted-foreground">
              Categories group inventory items. A category that is still used by
              inventory items cannot be deleted.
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
