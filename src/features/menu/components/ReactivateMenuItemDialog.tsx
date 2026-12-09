import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, RotateCcw } from "lucide-react";

import { updateMenuItem } from "@/features/menu/api/menu-api";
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

type ReactivateMenuItemDialogProps = {
  menuItem: MenuItem;
  onClose: () => void;
  onSuccess: (menuItem: MenuItem) => void;
};

function getReactivateErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 403) {
      return "You do not have permission to reactivate menu items.";
    }

    if (error.status === 404) {
      return "This menu item could not be found. It may have been removed.";
    }

    return error.message;
  }

  return "Unable to reactivate the menu item. Please try again.";
}

export default function ReactivateMenuItemDialog({
  menuItem,
  onClose,
  onSuccess,
}: ReactivateMenuItemDialogProps) {
  const queryClient = useQueryClient();

  const reactivateMutation = useMutation({
    mutationFn: () =>
      updateMenuItem(menuItem.id, {
        name: menuItem.name,
        label: menuItem.label,
        route: menuItem.route,
        icon: menuItem.icon,
        parentMenuItemId: menuItem.parentMenuItemId,
        sortOrder: menuItem.sortOrder,
        isActive: true,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: menuItemsQueryKey });
      onSuccess(menuItem);
    },
  });

  return (
    <Dialog
      open
      disablePointerDismissal={reactivateMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !reactivateMutation.isPending) {
          onClose();
        }
      }}
    >
      <DialogContent
        className="max-w-md"
        showCloseButton={!reactivateMutation.isPending}
      >
        <DialogHeader>
          <DialogTitle>Reactivate menu item?</DialogTitle>
          <DialogDescription>
            The menu item becomes active again. Its existing group assignments
            are preserved, so it becomes visible through those assignments
            without needing to be reassigned.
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

        {reactivateMutation.isError && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{getReactivateErrorMessage(reactivateMutation.error)}</span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={reactivateMutation.isPending}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => reactivateMutation.mutate()}
            disabled={reactivateMutation.isPending}
            className="h-10 px-4"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            {reactivateMutation.isPending
              ? "Reactivating..."
              : "Reactivate menu item"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
