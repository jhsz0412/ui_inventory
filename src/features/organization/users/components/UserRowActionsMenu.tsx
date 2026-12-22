import { Menu } from "@base-ui/react/menu";
import {
  BriefcaseBusiness,
  Eye,
  MoreHorizontal,
  Pencil,
  Power,
  ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";

type UserRowActionsMenuProps = {
  userLabel: string;
  isActive: boolean;
  hasLinkedEmployee: boolean;
  canManageUsers: boolean;
  canManageUserRoles: boolean;
  onViewDetails: () => void;
  onViewEmployee: () => void;
  onManageRoles: () => void;
  onEdit: () => void;
  onToggleStatus: () => void;
};

const itemClassName =
  "flex min-h-9 cursor-default items-center gap-2 rounded-md px-2.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

export default function UserRowActionsMenu({
  userLabel,
  isActive,
  hasLinkedEmployee,
  canManageUsers,
  canManageUserRoles,
  onViewDetails,
  onViewEmployee,
  onManageRoles,
  onEdit,
  onToggleStatus,
}: UserRowActionsMenuProps) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Open menu actions for ${userLabel}`}
            title="User actions"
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
            {hasLinkedEmployee && (
              <Menu.Item onClick={onViewEmployee} className={itemClassName}>
                <BriefcaseBusiness aria-hidden="true" />
                View employee
              </Menu.Item>
            )}
            {canManageUserRoles && (
              <Menu.Item onClick={onManageRoles} className={itemClassName}>
                <ShieldCheck aria-hidden="true" />
                Manage roles
              </Menu.Item>
            )}
            {canManageUsers && (
              <Menu.Item onClick={onEdit} className={itemClassName}>
                <Pencil aria-hidden="true" />
                Edit user
              </Menu.Item>
            )}
            {canManageUsers && (
              <Menu.Item
                onClick={onToggleStatus}
                className={
                  isActive
                    ? `${itemClassName} text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive`
                    : `${itemClassName} text-emerald-700 data-highlighted:bg-emerald-500/10 data-highlighted:text-emerald-700 dark:text-emerald-400 dark:data-highlighted:text-emerald-400`
                }
              >
                <Power aria-hidden="true" />
                {isActive ? "Deactivate user" : "Activate user"}
              </Menu.Item>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
