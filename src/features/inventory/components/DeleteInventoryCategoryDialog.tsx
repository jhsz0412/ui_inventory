import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import { deleteInventoryCategory } from "@/features/inventory/api/inventory-api";
import { inventoryCategoriesQueryKey } from "@/features/inventory/hooks/use-inventory-categories";
import type { InventoryCategory } from "@/features/inventory/types/inventory-category";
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

type DeleteInventoryCategoryDialogProps = {
  category: InventoryCategory;
  onClose: () => void;
  onSuccess: () => void;
};

export default function DeleteInventoryCategoryDialog({
  category,
  onClose,
  onSuccess,
}: DeleteInventoryCategoryDialogProps) {
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: () => deleteInventoryCategory(category.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: inventoryCategoriesQueryKey,
      });

      onSuccess();
    },
  });

  const deleteError = deleteMutation.isError
    ? getInventoryErrorMessage(
        deleteMutation.error,
        "Unable to delete the category.",
      )
    : "";

  const isConflict =
    deleteMutation.error instanceof ApiError &&
    deleteMutation.error.status === 409;

  return (
    <Dialog
      open
      disablePointerDismissal={deleteMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !deleteMutation.isPending) {
          onClose();
        }
      }}
    >
      <DialogContent showCloseButton={!deleteMutation.isPending}>
        <DialogHeader>
          <DialogTitle>Delete category?</DialogTitle>
          <DialogDescription>
            This permanently removes the category. Categories that are still
            referenced by inventory items cannot be deleted.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">
            {category.code} — {category.name}
          </p>
          <p className="mt-1 text-muted-foreground">
            {category.description || "No description provided."}
          </p>
        </div>

        {deleteError && (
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
                {isConflict ? "Deletion blocked" : "Unable to delete category"}
              </p>
              <p className="mt-1">{deleteError}</p>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={deleteMutation.isPending}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => deleteMutation.mutate()}
            disabled={deleteMutation.isPending}
            className="h-10 px-4"
          >
            {deleteMutation.isPending ? "Deleting..." : "Delete category"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
