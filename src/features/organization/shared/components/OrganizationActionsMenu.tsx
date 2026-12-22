import { Menu } from "@base-ui/react/menu";
import { Download, Plus, RefreshCw, Settings, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type OrganizationActionsMenuProps = {
  onAdd?: () => void;
  onImport?: () => void;
  onExport?: () => void;
  onRefresh: () => void;
  isExporting: boolean;
  isRefreshing: boolean;
};

const itemClassName =
  "flex min-h-9 cursor-default items-center gap-2 rounded-md px-2.5 text-sm outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

export default function OrganizationActionsMenu({
  onAdd,
  onImport,
  onExport,
  onRefresh,
  isExporting,
  isRefreshing,
}: OrganizationActionsMenuProps) {
  return (
    <Menu.Root modal={false}>
      <Menu.Trigger render={<Button className="h-10 gap-2 px-4" />}>
        <Settings className="size-4" aria-hidden="true" />
        Actions
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={6} className="z-50">
          <Menu.Popup className="min-w-40 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none">
            {onAdd && (
              <Menu.Item onClick={onAdd} className={itemClassName}>
                <Plus aria-hidden="true" />
                Add
              </Menu.Item>
            )}
            {onImport && (
              <Menu.Item onClick={onImport} className={itemClassName}>
                <Upload aria-hidden="true" />
                Import
              </Menu.Item>
            )}
            {onExport && (
              <Menu.Item
                onClick={onExport}
                disabled={isExporting}
                className={itemClassName}
              >
                <Download aria-hidden="true" />
                {isExporting ? "Exporting..." : "Export"}
              </Menu.Item>
            )}
            <Menu.Item
              onClick={onRefresh}
              disabled={isRefreshing}
              className={itemClassName}
            >
              <RefreshCw className={cn(isRefreshing && "animate-spin")} aria-hidden="true" />
              {isRefreshing ? "Refreshing..." : "Refresh"}
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
