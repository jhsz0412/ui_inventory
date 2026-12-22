import { Menu } from "@base-ui/react/menu";
import {
  Eye,
  MoreHorizontal,
  Pencil,
  Power,
  UserRound,
} from "lucide-react";

import { Button } from "@/components/ui/button";

type EmployeeRowActionsMenuProps = {
  employeeLabel: string;
  isActive: boolean;
  hasLinkedUser: boolean;
  canManageEmployees: boolean;
  onViewDetails: () => void;
  onViewUserAccount: () => void;
  onEdit: () => void;
  onToggleStatus: () => void;
};

const itemClassName =
  "flex min-h-9 cursor-default items-center gap-2 rounded-md px-2.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

export default function EmployeeRowActionsMenu({
  employeeLabel,
  isActive,
  hasLinkedUser,
  canManageEmployees,
  onViewDetails,
  onViewUserAccount,
  onEdit,
  onToggleStatus,
}: EmployeeRowActionsMenuProps) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Open menu actions for ${employeeLabel}`}
            title="Employee actions"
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
            {hasLinkedUser && (
              <Menu.Item onClick={onViewUserAccount} className={itemClassName}>
                <UserRound aria-hidden="true" />
                View user account
              </Menu.Item>
            )}
            {canManageEmployees && (
              <Menu.Item onClick={onEdit} className={itemClassName}>
                <Pencil aria-hidden="true" />
                Edit employee
              </Menu.Item>
            )}
            {canManageEmployees && (
              <Menu.Item
                onClick={onToggleStatus}
                className={
                  isActive
                    ? `${itemClassName} text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive`
                    : `${itemClassName} text-emerald-700 data-highlighted:bg-emerald-500/10 data-highlighted:text-emerald-700 dark:text-emerald-400 dark:data-highlighted:text-emerald-400`
                }
              >
                <Power aria-hidden="true" />
                {isActive ? "Deactivate employee" : "Activate employee"}
              </Menu.Item>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
