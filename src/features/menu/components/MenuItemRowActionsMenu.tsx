import { Menu } from "@base-ui/react/menu";
import {
  Eye,
  MoreHorizontal,
  Pencil,
  Power,
  RotateCcw,
} from "lucide-react";

import { Button } from "@/components/ui/button";

type MenuItemRowActionsMenuProps = {
  itemLabel: string;
  isActive: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onViewDetails: () => void;
  onEdit: () => void;
  onDeactivate: () => void;
  onReactivate: () => void;
};

const itemClassName =
  "flex min-h-9 cursor-default items-center gap-2 rounded-md px-2.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

export default function MenuItemRowActionsMenu({
  itemLabel,
  isActive,
  canUpdate,
  canDelete,
  onViewDetails,
  onEdit,
  onDeactivate,
  onReactivate,
}: MenuItemRowActionsMenuProps) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Open menu actions for ${itemLabel}`}
            title="Menu item actions"
            className="text-muted-foreground"
          />
        }
      >
        <MoreHorizontal className="size-4" aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={6} className="z-50">
          <Menu.Popup className="min-w-48 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none">
            <Menu.Item onClick={onViewDetails} className={itemClassName}>
              <Eye aria-hidden="true" />
              View details
            </Menu.Item>
            {canUpdate && (
              <Menu.Item onClick={onEdit} className={itemClassName}>
                <Pencil aria-hidden="true" />
                Edit menu item
              </Menu.Item>
            )}
            {canDelete && isActive && (
              <Menu.Item
                onClick={onDeactivate}
                className={`${itemClassName} text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive`}
              >
                <Power aria-hidden="true" />
                Deactivate menu item
              </Menu.Item>
            )}
            {canUpdate && !isActive && (
              <Menu.Item onClick={onReactivate} className={itemClassName}>
                <RotateCcw aria-hidden="true" />
                Reactivate menu item
              </Menu.Item>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
