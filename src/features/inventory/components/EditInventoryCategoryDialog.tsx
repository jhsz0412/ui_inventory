import { LoaderCircle } from "lucide-react";

import InventoryCategoryForm from "@/features/inventory/components/InventoryCategoryForm";
import { useInventoryCategory } from "@/features/inventory/hooks/use-inventory-categories";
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

type EditInventoryCategoryDialogProps = {
  categoryId: string;
  onClose: () => void;
  onSuccess: () => void;
};

export default function EditInventoryCategoryDialog({
  categoryId,
  onClose,
  onSuccess,
}: EditInventoryCategoryDialogProps) {
  const categoryQuery = useInventoryCategory(categoryId);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit category</DialogTitle>
          <DialogDescription>
            Update the category name and description. The category code cannot
            be changed after creation.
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
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void categoryQuery.refetch()}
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
        ) : categoryQuery.data ? (
          <InventoryCategoryForm
            key={categoryQuery.data.id}
            category={categoryQuery.data}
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
