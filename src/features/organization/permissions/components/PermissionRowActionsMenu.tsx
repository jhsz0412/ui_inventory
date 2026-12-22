import { Menu } from "@base-ui/react/menu";
import { Eye, MoreHorizontal, Pencil, ShieldCheck, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";

type PermissionRowActionsMenuProps = {
  permissionLabel: string;
  canManage: boolean;
  onViewDetails: () => void;
  onViewRoles: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

const itemClassName =
  "flex min-h-9 cursor-default items-center gap-2 rounded-md px-2.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

export default function PermissionRowActionsMenu({
  permissionLabel,
  canManage,
  onViewDetails,
  onViewRoles,
  onEdit,
  onDelete,
}: PermissionRowActionsMenuProps) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Open menu actions for ${permissionLabel}`}
            title="Permission actions"
            className="text-muted-foreground"
          />
        }
      >
        <MoreHorizontal className="size-4" aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={6} className="z-50">
          <Menu.Popup className="min-w-52 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none">
            <Menu.Item onClick={onViewDetails} className={itemClassName}>
              <Eye aria-hidden="true" />
              View details
            </Menu.Item>
            {canManage && (
              <Menu.Item onClick={onViewRoles} className={itemClassName}>
                <ShieldCheck aria-hidden="true" />
                View assigned roles
              </Menu.Item>
            )}
            {canManage && (
              <Menu.Item onClick={onEdit} className={itemClassName}>
                <Pencil aria-hidden="true" />
                Edit permission
              </Menu.Item>
            )}
            {canManage && (
              <Menu.Item
                onClick={onDelete}
                className={`${itemClassName} text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive`}
              >
                <Trash2 aria-hidden="true" />
                Delete permission
              </Menu.Item>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
