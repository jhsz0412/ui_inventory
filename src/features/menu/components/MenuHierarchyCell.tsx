import { ChevronDown, ChevronRight } from "lucide-react";

import type { MenuItem } from "@/features/menu/types/menu-item";
import { resolveMenuIcon } from "@/features/menu/utils/menu-icon";

type MenuHierarchyCellProps = {
  item: MenuItem;
  depth: number;
  hasChildren: boolean;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  collapseDisabled?: boolean;
};

function renderMenuIcon(iconName: string | null, className: string) {
  const Icon = resolveMenuIcon(iconName);

  return <Icon className={className} aria-hidden="true" />;
}

export default function MenuHierarchyCell({
  item,
  depth,
  hasChildren,
  isCollapsed,
  onToggleCollapse,
  collapseDisabled = false,
}: MenuHierarchyCellProps) {
  return (
    <div
      className="flex items-center gap-2"
      style={{ paddingLeft: `${depth * 1.25}rem` }}
    >
      {hasChildren ? (
        <button
          type="button"
          onClick={onToggleCollapse}
          disabled={collapseDisabled}
          aria-label={isCollapsed ? `Expand ${item.label}` : `Collapse ${item.label}`}
          aria-expanded={!isCollapsed}
          className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-50"
        >
          {isCollapsed ? (
            <ChevronRight className="size-4" aria-hidden="true" />
          ) : (
            <ChevronDown className="size-4" aria-hidden="true" />
          )}
        </button>
      ) : (
        <span className="size-6 shrink-0" aria-hidden="true" />
      )}

      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40 text-muted-foreground">
        {renderMenuIcon(item.icon, "size-4")}
      </span>

      <div className="min-w-0">
        <p className="truncate font-medium">{item.label}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {item.name}
          {item.icon ? ` · ${item.icon}` : ""}
        </p>
      </div>
    </div>
  );
}
