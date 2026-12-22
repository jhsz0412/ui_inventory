import { Menu } from "@base-ui/react/menu";
import {
  Eye,
  MoreHorizontal,
  Pencil,
  Power,
  UserCog,
} from "lucide-react";

import { Button } from "@/components/ui/button";

type GroupRowActionsMenuProps = {
  groupLabel: string;
  isActive: boolean;
  canManageGroups: boolean;
  onViewDetails: () => void;
  onManageMembers: () => void;
  onEdit: () => void;
  onToggleStatus: () => void;
};

const itemClassName =
  "flex min-h-9 cursor-default items-center gap-2 rounded-md px-2.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

export default function GroupRowActionsMenu({
  groupLabel,
  isActive,
  canManageGroups,
  onViewDetails,
  onManageMembers,
  onEdit,
  onToggleStatus,
}: GroupRowActionsMenuProps) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Open menu actions for ${groupLabel}`}
            title="Group actions"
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
            {canManageGroups && (
              <Menu.Item onClick={onManageMembers} className={itemClassName}>
                <UserCog aria-hidden="true" />
                Manage members
              </Menu.Item>
            )}
            {canManageGroups && (
              <Menu.Item onClick={onEdit} className={itemClassName}>
                <Pencil aria-hidden="true" />
                Edit group
              </Menu.Item>
            )}
            {canManageGroups && (
              <Menu.Item
                onClick={onToggleStatus}
                className={
                  isActive
                    ? `${itemClassName} text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive`
                    : `${itemClassName} text-emerald-700 data-highlighted:bg-emerald-500/10 data-highlighted:text-emerald-700 dark:text-emerald-400 dark:data-highlighted:text-emerald-400`
                }
              >
                <Power aria-hidden="true" />
                {isActive ? "Deactivate group" : "Activate group"}
              </Menu.Item>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
