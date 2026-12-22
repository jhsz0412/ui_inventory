import { Menu } from "@base-ui/react/menu";
import {
  Eye,
  KeyRound,
  MoreHorizontal,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";

import { Button } from "@/components/ui/button";

type RoleRowActionsMenuProps = {
  roleLabel: string;
  canManageRoles: boolean;
  canManagePermissions: boolean;
  canManageUserRoles: boolean;
  onViewDetails: () => void;
  onEdit: () => void;
  onManagePermissions: () => void;
  onViewAssignedUsers: () => void;
  onDelete: () => void;
};

const itemClassName =
  "flex min-h-9 cursor-default items-center gap-2 rounded-md px-2.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

export default function RoleRowActionsMenu({
  roleLabel,
  canManageRoles,
  canManagePermissions,
  canManageUserRoles,
  onViewDetails,
  onEdit,
  onManagePermissions,
  onViewAssignedUsers,
  onDelete,
}: RoleRowActionsMenuProps) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Open menu actions for ${roleLabel}`}
            title="Role actions"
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
            {canManagePermissions && (
              <Menu.Item
                onClick={onManagePermissions}
                className={itemClassName}
              >
                <KeyRound aria-hidden="true" />
                Manage permissions
              </Menu.Item>
            )}
            {canManageUserRoles && (
              <Menu.Item
                onClick={onViewAssignedUsers}
                className={itemClassName}
              >
                <Users aria-hidden="true" />
                View assigned users
              </Menu.Item>
            )}
            {canManageRoles && (
              <Menu.Item onClick={onEdit} className={itemClassName}>
                <Pencil aria-hidden="true" />
                Edit role
              </Menu.Item>
            )}
            {canManageRoles && (
              <Menu.Item
                onClick={onDelete}
                className={`${itemClassName} text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive`}
              >
                <Trash2 aria-hidden="true" />
                Delete role
              </Menu.Item>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
