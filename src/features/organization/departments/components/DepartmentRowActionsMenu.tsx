import { Menu } from "@base-ui/react/menu";
import {
  Eye,
  MoreHorizontal,
  Pencil,
  Power,
  Star,
  StarOff,
} from "lucide-react";

import { Button } from "@/components/ui/button";

type DepartmentRowActionsMenuProps = {
  departmentLabel: string;
  isActive: boolean;
  isProcessingDepartment: boolean;
  canUpdate: boolean;
  canToggleProcessing: boolean;
  onViewDetails: () => void;
  onEdit: () => void;
  onToggleProcessing: () => void;
  onToggleStatus: () => void;
};

const itemClassName =
  "flex min-h-9 cursor-default items-center gap-2 rounded-md px-2.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

export default function DepartmentRowActionsMenu({
  departmentLabel,
  isActive,
  isProcessingDepartment,
  canUpdate,
  canToggleProcessing,
  onViewDetails,
  onEdit,
  onToggleProcessing,
  onToggleStatus,
}: DepartmentRowActionsMenuProps) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Open menu actions for ${departmentLabel}`}
            title="Department actions"
            className="text-muted-foreground"
          />
        }
      >
        <MoreHorizontal className="size-4" aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={6} className="z-50">
          <Menu.Popup className="min-w-60 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none">
            <Menu.Item onClick={onViewDetails} className={itemClassName}>
              <Eye aria-hidden="true" />
              View details
            </Menu.Item>
            {canToggleProcessing && (
              <Menu.Item onClick={onToggleProcessing} className={itemClassName}>
                {isProcessingDepartment ? (
                  <StarOff aria-hidden="true" />
                ) : (
                  <Star aria-hidden="true" />
                )}
                {isProcessingDepartment
                  ? "Remove processing designation"
                  : "Set as processing department"}
              </Menu.Item>
            )}
            {canUpdate && (
              <Menu.Item onClick={onEdit} className={itemClassName}>
                <Pencil aria-hidden="true" />
                Edit department
              </Menu.Item>
            )}
            {canUpdate && (
              <Menu.Item
                onClick={onToggleStatus}
                className={
                  isActive
                    ? `${itemClassName} text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive`
                    : `${itemClassName} text-emerald-700 data-highlighted:bg-emerald-500/10 data-highlighted:text-emerald-700 dark:text-emerald-400 dark:data-highlighted:text-emerald-400`
                }
              >
                <Power aria-hidden="true" />
                {isActive ? "Deactivate department" : "Activate department"}
              </Menu.Item>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
