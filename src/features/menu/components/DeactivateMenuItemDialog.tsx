import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, Power } from "lucide-react";

import { deactivateMenuItem } from "@/features/menu/api/menu-api";
import MenuStatusBadge from "@/features/menu/components/MenuStatusBadge";
import { menuItemsQueryKey } from "@/features/menu/hooks/use-menu-items";
import type { MenuItem } from "@/features/menu/types/menu-item";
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

type DeactivateMenuItemDialogProps = {
  menuItem: MenuItem;
  onClose: () => void;
  onSuccess: (menuItem: MenuItem) => void;
};

function getDeactivateErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 403) {
      return "You do not have permission to deactivate menu items.";
    }

    if (error.status === 404) {
      return "This menu item could not be found. It may have already been removed.";
    }

    return error.message;
  }

  return "Unable to deactivate the menu item. Please try again.";
}

export default function DeactivateMenuItemDialog({
  menuItem,
  onClose,
  onSuccess,
}: DeactivateMenuItemDialogProps) {
  const queryClient = useQueryClient();

  const deactivateMutation = useMutation({
    mutationFn: () => deactivateMenuItem(menuItem.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: menuItemsQueryKey });
      onSuccess(menuItem);
    },
  });

  return (
    <Dialog
      open
      disablePointerDismissal={deactivateMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !deactivateMutation.isPending) {
          onClose();
        }
      }}
    >
      <DialogContent
        className="max-w-md"
        showCloseButton={!deactivateMutation.isPending}
      >
        <DialogHeader>
          <DialogTitle>Deactivate menu item?</DialogTitle>
          <DialogDescription>
            The menu item is not permanently deleted. It is marked inactive and
            removed from navigation, but its group assignments are preserved.
            Reactivating it later restores visibility through those existing
            assignments.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border border-border bg-muted/40 p-4">
          <div className="flex items-center justify-between gap-3">
            <p className="font-medium">{menuItem.label}</p>
            <MenuStatusBadge isActive={menuItem.isActive} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {menuItem.name}
            {menuItem.route ? ` · ${menuItem.route}` : " · Grouping menu"}
          </p>
        </div>

        {deactivateMutation.isError && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{getDeactivateErrorMessage(deactivateMutation.error)}</span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={deactivateMutation.isPending}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => deactivateMutation.mutate()}
            disabled={deactivateMutation.isPending}
            className="h-10 px-4"
          >
            <Power className="size-4" aria-hidden="true" />
            {deactivateMutation.isPending
              ? "Deactivating..."
              : "Deactivate menu item"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
