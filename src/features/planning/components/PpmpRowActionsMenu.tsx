import { Menu } from "@base-ui/react/menu";
import { Eye, MoreHorizontal, TrendingUp } from "lucide-react";

import { Button } from "@/components/ui/button";

type PpmpRowActionsMenuProps = {
  ppmpLabel: string;
  canViewUtilization: boolean;
  onViewDetails: () => void;
  onViewUtilization: () => void;
};

const itemClassName =
  "flex min-h-9 cursor-default items-center gap-2 rounded-md px-2.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0";

export default function PpmpRowActionsMenu({
  ppmpLabel,
  canViewUtilization,
  onViewDetails,
  onViewUtilization,
}: PpmpRowActionsMenuProps) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Open menu actions for ${ppmpLabel}`}
            title="PPMP actions"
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
            {canViewUtilization && (
              <Menu.Item
                onClick={onViewUtilization}
                className={`${itemClassName} text-emerald-700 data-highlighted:bg-emerald-500/10 data-highlighted:text-emerald-700 dark:text-emerald-400 dark:data-highlighted:text-emerald-400`}
              >
                <TrendingUp aria-hidden="true" />
                View utilization
              </Menu.Item>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
