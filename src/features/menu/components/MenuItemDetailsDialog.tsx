import type { ReactNode } from "react";
import {
  CalendarDays,
  Clock3,
  LoaderCircle,
  Pencil,
  Power,
  RotateCcw,
} from "lucide-react";

import MenuStatusBadge from "@/features/menu/components/MenuStatusBadge";
import { useMenuItem } from "@/features/menu/hooks/use-menu-items";
import type { MenuItem } from "@/features/menu/types/menu-item";
import { resolveMenuIcon } from "@/features/menu/utils/menu-icon";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

type MenuItemDetailsDialogProps = {
  menuItemId: string;
  menuItems: MenuItem[];
  onClose: () => void;
  onEdit: (item: MenuItem) => void;
  onDeactivate?: (item: MenuItem) => void;
  onReactivate?: (item: MenuItem) => void;
  canEdit?: boolean;
};

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 403) {
      return "You do not have permission to view menu items.";
    }

    if (error.status === 404) {
      return "This menu item could not be found. It may have been removed.";
    }

    return error.message;
  }

  return "Unable to load the menu item details. Please try again.";
}

function renderMenuIcon(iconName: string | null, className: string) {
  const Icon = resolveMenuIcon(iconName);

  return <Icon className={className} aria-hidden="true" />;
}

function DetailItem({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm font-medium">{children}</dd>
    </div>
  );
}

export default function MenuItemDetailsDialog({
  menuItemId,
  menuItems,
  onClose,
  onEdit,
  onDeactivate,
  onReactivate,
  canEdit = true,
}: MenuItemDetailsDialogProps) {
  const menuItemQuery = useMenuItem(menuItemId);
  const menuItem = menuItemQuery.data;

  const parentLabel =
    menuItem?.parentMenuItemId
      ? (menuItems.find((item) => item.id === menuItem.parentMenuItemId)
          ?.label ?? "Unknown parent")
      : "Top-level";

  const showDeactivate = Boolean(
    menuItem && menuItem.isActive && onDeactivate,
  );
  const showReactivate = Boolean(
    menuItem && !menuItem.isActive && onReactivate,
  );

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent className="max-w-2xl">
        <SheetHeader>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Navigation
          </p>
          <SheetTitle className="mt-1">Menu item details</SheetTitle>
          <SheetDescription className="mt-1">
            Review navigation metadata, placement, and active state.
          </SheetDescription>
        </SheetHeader>

        {menuItemQuery.isPending ? (
          <SheetBody className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading menu item details...
          </SheetBody>
        ) : menuItemQuery.isError ? (
          <SheetBody className="space-y-4 text-center">
            <p className="font-medium">Unable to load menu item details</p>
            <p className="text-sm text-muted-foreground">
              {getLoadErrorMessage(menuItemQuery.error)}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void menuItemQuery.refetch()}
                className="h-10 px-4"
              >
                Try again
              </Button>
            </div>
          </SheetBody>
        ) : menuItem ? (
          <SheetBody className="space-y-5">
            <div className="flex items-start gap-4 rounded-xl border border-border bg-muted/30 p-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                {renderMenuIcon(menuItem.icon, "size-5")}
              </span>

              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Menu item
                </p>
                <p className="mt-0.5 truncate text-base font-semibold">
                  {menuItem.label}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <MenuStatusBadge isActive={menuItem.isActive} />
                  <span className="font-mono text-xs text-muted-foreground">
                    {menuItem.name}
                  </span>
                </div>
              </div>
            </div>

            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailItem label="Label">{menuItem.label}</DetailItem>
              <DetailItem label="Name">{menuItem.name}</DetailItem>
              <DetailItem label="Route">
                {menuItem.route || "Grouping menu (no route)"}
              </DetailItem>
              <DetailItem label="Icon">{menuItem.icon || "—"}</DetailItem>
              <DetailItem label="Parent menu">{parentLabel}</DetailItem>
              <DetailItem label="Sort order">{menuItem.sortOrder}</DetailItem>
              <DetailItem label="Date created">
                <span className="inline-flex items-center gap-2">
                  <CalendarDays
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  {formatDateTime(menuItem.createdAtUtc)}
                </span>
              </DetailItem>
              <DetailItem label="Last updated">
                {menuItem.updatedAtUtc ? (
                  <span className="inline-flex items-center gap-2">
                    <Clock3
                      className="size-4 shrink-0 text-muted-foreground"
                      aria-hidden="true"
                    />
                    {formatDateTime(menuItem.updatedAtUtc)}
                  </span>
                ) : (
                  "Not updated since creation"
                )}
              </DetailItem>
            </dl>

            {!menuItem.isActive && (
              <p className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
                This menu item is inactive. It is hidden from navigation, but its
                group assignments are preserved and become active again if the
                item is reactivated.
              </p>
            )}
          </SheetBody>
        ) : (
          <SheetBody className="text-sm text-muted-foreground">
            This menu item could not be loaded.
          </SheetBody>
        )}

        <SheetFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 px-4"
          >
            Close
          </Button>
          {showDeactivate && menuItem && onDeactivate && (
            <Button
              type="button"
              variant="destructive"
              onClick={() => onDeactivate(menuItem)}
              className="h-10 px-4"
            >
              <Power className="size-4" aria-hidden="true" />
              Deactivate
            </Button>
          )}
          {showReactivate && menuItem && onReactivate && (
            <Button
              type="button"
              onClick={() => onReactivate(menuItem)}
              className="h-10 px-4"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Reactivate
            </Button>
          )}
          {canEdit && menuItem && (
            <Button
              type="button"
              onClick={() => onEdit(menuItem)}
              className="h-10 px-4"
            >
              <Pencil className="size-4" aria-hidden="true" />
              Edit menu item
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
