import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert } from "lucide-react";

import {
  deleteInventoryItem,
  permanentlyDeleteInventoryItem,
  restoreInventoryItem,
} from "@/features/inventory/api/inventory-api";
import { inventoryItemsQueryKey } from "@/features/inventory/hooks/use-inventory-items";
import { inventoryStockQueryKey } from "@/features/inventory/hooks/use-inventory-stock";
import type { InventoryItem } from "@/features/inventory/types/inventory-item";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type InventoryItemAction =
  | "deactivate"
  | "restore"
  | "permanent-delete";

type InventoryItemActionDialogProps = {
  item: InventoryItem;
  action: InventoryItemAction;
  onClose: () => void;
  onSuccess: (action: InventoryItemAction) => void;
};

const actionContent: Record<
  InventoryItemAction,
  {
    title: string;
    description: string;
    confirmLabel: string;
    pendingLabel: string;
    errorFallback: string;
  }
> = {
  deactivate: {
    title: "Deactivate inventory item?",
    description:
      "The item will be marked inactive and cannot be used for new inventory activity. You can restore it later.",
    confirmLabel: "Deactivate item",
    pendingLabel: "Deactivating...",
    errorFallback: "Unable to deactivate the inventory item.",
  },
  restore: {
    title: "Restore inventory item?",
    description:
      "The item will be marked active and become available for inventory activity again.",
    confirmLabel: "Restore item",
    pendingLabel: "Restoring...",
    errorFallback: "Unable to restore the inventory item.",
  },
  "permanent-delete": {
    title: "Permanently delete inventory item?",
    description:
      "This action cannot be undone. Only inactive items with no stock history or module references can be permanently deleted.",
    confirmLabel: "Permanently delete",
    pendingLabel: "Deleting...",
    errorFallback: "Unable to permanently delete the inventory item.",
  },
};

export default function InventoryItemActionDialog({
  item,
  action,
  onClose,
  onSuccess,
}: InventoryItemActionDialogProps) {
  const queryClient = useQueryClient();
  const [confirmation, setConfirmation] = useState("");
  const content = actionContent[action];
  const isPermanentDelete = action === "permanent-delete";

  const actionMutation = useMutation({
    mutationFn: async () => {
      switch (action) {
        case "deactivate":
          await deleteInventoryItem(item.id);
          return;
        case "restore":
          await restoreInventoryItem(item.id);
          return;
        case "permanent-delete":
          await permanentlyDeleteInventoryItem(item.id);
          return;
      }
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: inventoryItemsQueryKey }),
        queryClient.invalidateQueries({ queryKey: inventoryStockQueryKey }),
      ]);

      onSuccess(action);
    },
  });

  const isConfirmed =
    !isPermanentDelete ||
    confirmation.trim().toUpperCase() === item.itemCode.toUpperCase();

  const actionError = actionMutation.isError
    ? getInventoryErrorMessage(actionMutation.error, content.errorFallback)
    : "";

  const isConflict =
    actionMutation.error instanceof ApiError &&
    actionMutation.error.status === 409;

  return (
    <Dialog
      open
      disablePointerDismissal={actionMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !actionMutation.isPending) {
          onClose();
        }
      }}
    >
      <DialogContent showCloseButton={!actionMutation.isPending}>
        <DialogHeader>
          <DialogTitle>{content.title}</DialogTitle>
          <DialogDescription>{content.description}</DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
          <p className="font-medium">
            {item.itemCode} — {item.name}
          </p>
          <p className="mt-1 text-muted-foreground">
            {item.isActive ? "Active" : "Inactive"}
          </p>
        </div>

        {isPermanentDelete && (
          <div className="space-y-2 rounded-md border border-destructive/30 bg-destructive/10 p-3">
            <p className="text-sm font-medium text-destructive">
              This permanently deletes the item and cannot be undone.
            </p>
            <Label htmlFor="permanent-delete-confirmation">
              Type {item.itemCode} to confirm
            </Label>
            <Input
              id="permanent-delete-confirmation"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              autoComplete="off"
              className="h-10"
              placeholder={item.itemCode}
              disabled={actionMutation.isPending}
            />
          </div>
        )}

        {actionError && (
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
                {isConflict ? "Action blocked" : "Unable to complete action"}
              </p>
              <p className="mt-1">{actionError}</p>
            </div>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={actionMutation.isPending}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant={isPermanentDelete ? "destructive" : "default"}
            onClick={() => actionMutation.mutate()}
            disabled={actionMutation.isPending || !isConfirmed}
            className="h-10 px-4"
          >
            {actionMutation.isPending
              ? content.pendingLabel
              : content.confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
