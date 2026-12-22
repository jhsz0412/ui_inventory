import { Menu } from "@base-ui/react/menu";
import { Eye, MoreHorizontal, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type CatalogAction = {
  label: string;
  icon: LucideIcon;
  onSelect: () => void;
  destructive?: boolean;
};

type InventoryCatalogRowActionsProps = {
  name: string;
  onView: () => void;
  actions: Array<CatalogAction | false>;
};

export default function InventoryCatalogRowActions({ name, onView, actions }: InventoryCatalogRowActionsProps) {
  const items: Array<CatalogAction | false> = [{ label: "View details", icon: Eye, onSelect: onView }, ...actions];

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger render={
        <Button type="button" variant="ghost" size="icon" aria-label={`Open menu actions for ${name}`} />
      }>
        <MoreHorizontal aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={6} className="z-50">
          <Menu.Popup className="min-w-48 rounded-lg border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none">
            {items.map((item) => item && (
              <Menu.Item
                key={item.label}
                onClick={item.onSelect}
                className={cn(
                  "flex min-h-9 cursor-default items-center gap-2 rounded-md px-2.5 text-sm outline-none [&_svg]:size-4",
                  item.destructive
                    ? "text-destructive data-highlighted:bg-destructive/10"
                    : "data-highlighted:bg-accent data-highlighted:text-accent-foreground",
                )}
              >
                <item.icon aria-hidden="true" />
                {item.label}
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
