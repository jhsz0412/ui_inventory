import { Menu } from "@base-ui/react/menu";
import {
  Eye,
  Lock,
  MoreHorizontal,
  Pencil,
  Trash2,
  Unlock,
} from "lucide-react";

import { Button } from "@/components/ui/button";

type FiscalYearRowActionsMenuProps = {
  fiscalYearLabel: string;
  isOpen: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  onViewDetails: () => void;
  onEdit: () => void;
  onToggleStatus: () => void;
  onDelete: () => void;
};

const itemClassName =
  "flex min-h-9 cursor-default items-center gap-2 rounded-md px-2.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0";

const destructiveClassName =
  "text-destructive data-highlighted:bg-destructive/10 data-highlighted:text-destructive";

export default function FiscalYearRowActionsMenu({
  fiscalYearLabel,
  isOpen,
  canUpdate,
  canDelete,
  onViewDetails,
  onEdit,
  onToggleStatus,
  onDelete,
}: FiscalYearRowActionsMenuProps) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Open menu actions for ${fiscalYearLabel}`}
            title="Fiscal year actions"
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
            {canUpdate && (
              <Menu.Item onClick={onEdit} className={itemClassName}>
                <Pencil aria-hidden="true" />
                Edit fiscal year
              </Menu.Item>
            )}
            {canUpdate && (
              <Menu.Item
                onClick={onToggleStatus}
                className={
                  isOpen
                    ? `${itemClassName} text-amber-700 data-highlighted:bg-amber-500/10 data-highlighted:text-amber-700 dark:text-amber-400 dark:data-highlighted:text-amber-400`
                    : `${itemClassName} text-emerald-700 data-highlighted:bg-emerald-500/10 data-highlighted:text-emerald-700 dark:text-emerald-400 dark:data-highlighted:text-emerald-400`
                }
              >
                {isOpen ? (
                  <Lock aria-hidden="true" />
                ) : (
                  <Unlock aria-hidden="true" />
                )}
                {isOpen ? "Close fiscal year" : "Open fiscal year"}
              </Menu.Item>
            )}
            {canDelete && (
              <Menu.Item
                onClick={onDelete}
                className={`${itemClassName} ${destructiveClassName}`}
              >
                <Trash2 aria-hidden="true" />
                Delete fiscal year
              </Menu.Item>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
