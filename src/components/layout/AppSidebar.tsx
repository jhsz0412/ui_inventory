import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Tooltip } from "@base-ui/react/tooltip";
import { ChevronDown, Menu, X } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";

import { useMenuItems } from "@/features/menu/hooks/use-menu-items";
import {
  buildMenuTree,
  normalizeMenuRoute,
} from "@/features/menu/utils/menu-utils";
import { resolveMenuIcon } from "@/features/menu/utils/menu-icon";
import type { MenuItemNode } from "@/features/menu/types/menu-item";
import { ApiError } from "@/services/api-error";

type AppSidebarProps = {
  open: boolean;
  collapsed: boolean;
  onClose: () => void;
  onToggleCollapsed: () => void;
};

function getMenuErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 403) {
      return "You do not have permission to view the navigation menu.";
    }

    if (error.status === 0) {
      return "Unable to connect to the API. Check that the backend is running.";
    }

    return error.message;
  }

  return error instanceof Error ? error.message : "Unable to load menu items.";
}

function CollapsedMenuTooltip({ label }: { label: string }) {
  return (
    <Tooltip.Portal>
      <Tooltip.Positioner side="right" sideOffset={10} className="z-[60]">
        <Tooltip.Popup
          role="tooltip"
          className="rounded-md border border-border bg-card px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-foreground shadow-md"
        >
          {label}
        </Tooltip.Popup>
      </Tooltip.Positioner>
    </Tooltip.Portal>
  );
}

export default function AppSidebar({
  open,
  collapsed,
  onClose,
  onToggleCollapsed,
}: AppSidebarProps) {
  const { pathname } = useLocation();

  const {
    data: items = [],
    isPending,
    isError,
    error,
    refetch,
  } = useMenuItems();

  const menuTree = useMemo(() => buildMenuTree(items), [items]);

  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set());
  const isCollapsed = collapsed && !open;
  const normalizedPathname = normalizeMenuRoute(pathname);

  const activeMenuRoute = useMemo(() => {
    const menuRoutes = new Set<string>();

    function collectRoutes(nodes: MenuItemNode[]) {
      for (const node of nodes) {
        if (node.route) {
          menuRoutes.add(normalizeMenuRoute(node.route));
        }

        collectRoutes(node.children);
      }
    }

    collectRoutes(menuTree);

    return (
      [...menuRoutes]
        .filter(
          (route) =>
            normalizedPathname === route ||
            (route !== "/" && normalizedPathname.startsWith(`${route}/`)),
        )
        .sort((left, right) => right.length - left.length)[0] ?? null
    );
  }, [menuTree, normalizedPathname]);

  function isMenuItemActive(node: MenuItemNode): boolean {
    return (
      node.route !== null &&
      normalizeMenuRoute(node.route) === activeMenuRoute
    );
  }

  function toggleExpanded(id: string) {
    setExpandedIds((previous) => {
      const next = new Set(previous);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  }

  function handleCollapsedParentClick(item: MenuItemNode) {
    setExpandedIds((previous) => {
      const next = new Set(previous);
      next.add(item.id);
      return next;
    });
    onToggleCollapsed();
  }

  function isBranchActive(node: MenuItemNode): boolean {
    return isMenuItemActive(node) || node.children.some(isBranchActive);
  }

  const collapsedItemClassName = (active: boolean) =>
    `flex size-12 items-center justify-center rounded-lg transition-colors ${
      active
        ? "bg-primary text-primary-foreground"
        : "text-muted-foreground hover:bg-muted hover:text-foreground"
    }`;

  function renderCollapsedMenuItem(item: MenuItemNode): ReactNode {
    const Icon = resolveMenuIcon(item.icon);
    const branchActive = isBranchActive(item);

    if (item.route) {
      return (
        <Tooltip.Root key={item.id}>
          <Tooltip.Trigger
            render={
              <Link
                to={item.route}
                onClick={onClose}
                aria-label={item.label}
                aria-current={isMenuItemActive(item) ? "page" : undefined}
                className={collapsedItemClassName(branchActive)}
              />
            }
          >
            <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
          </Tooltip.Trigger>
          <CollapsedMenuTooltip label={item.label} />
        </Tooltip.Root>
      );
    }

    return (
      <Tooltip.Root key={item.id}>
        <Tooltip.Trigger
          onClick={() => handleCollapsedParentClick(item)}
          aria-label={item.label}
          className={collapsedItemClassName(branchActive)}
        >
          <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
        </Tooltip.Trigger>
        <CollapsedMenuTooltip label={item.label} />
      </Tooltip.Root>
    );
  }

  function renderMenuItem(item: MenuItemNode, depth = 0): ReactNode {
    const Icon = resolveMenuIcon(item.icon);
    const hasChildren = item.children.length > 0;
    const isExpanded = expandedIds.has(item.id);
    const branchActive = isBranchActive(item);

    const linkClassName = (isActive: boolean) => {
      if (isActive) {
        return "flex min-w-0 flex-1 items-center gap-3 rounded-lg bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground transition-colors";
      }

      if (!item.route && branchActive) {
        return "flex min-w-0 flex-1 items-center gap-3 rounded-lg bg-primary px-3 py-2.5 text-sm font-medium text-foreground transition-colors";
      }

      return "flex min-w-0 flex-1 items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";
    };

    return (
      <div key={item.id} style={{ paddingLeft: depth > 0 ? 12 : 0 }}>
        <div className="flex items-center gap-1">
          {item.route ? (
            <Link
              to={item.route}
              onClick={onClose}
              aria-current={isMenuItemActive(item) ? "page" : undefined}
              className={linkClassName(branchActive)}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
            </Link>
          ) : hasChildren ? (
            <button
              type="button"
              onClick={() => toggleExpanded(item.id)}
              aria-expanded={isExpanded}
              className={linkClassName(branchActive)}
            >
              <Icon size={18} strokeWidth={1.8} />
              <span className="min-w-0 flex-1 truncate text-left">
                {item.label}
              </span>
              <ChevronDown
                size={16}
                className={`shrink-0 transition-transform ${
                  isExpanded ? "rotate-180" : ""
                }`}
              />
            </button>
          ) : (
            <div
              className={`${linkClassName(false)} cursor-default`}
              aria-disabled="true"
            >
              <Icon size={18} strokeWidth={1.8} />
              <span className="min-w-0 flex-1 truncate">{item.label}</span>
            </div>
          )}

          {item.route && hasChildren && (
            <button
              type="button"
              aria-label={`Toggle ${item.label} submenu`}
              aria-expanded={isExpanded}
              onClick={() => toggleExpanded(item.id)}
              className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <ChevronDown
                size={16}
                className={`transition-transform ${
                  isExpanded ? "rotate-180" : ""
                }`}
              />
            </button>
          )}
        </div>

        {hasChildren && isExpanded && (
          <div className="mt-1 space-y-1">
            {item.children.map((child) => renderMenuItem(child, depth + 1))}
          </div>
        )}
      </div>
    );
  }

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        id="app-sidebar"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-card transition-[width,transform] duration-200 lg:translate-x-0 ${
          isCollapsed ? "lg:w-20" : ""
        } ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div
          className={`flex h-19 shrink-0 items-center border-b border-border ${
            isCollapsed
              ? "flex-col justify-center gap-1 px-2"
              : "justify-between gap-2 px-4"
          }`}
        >
          <NavLink
            to="/"
            onClick={onClose}
            aria-label="GSD Inventory Management System home"
            className={`flex min-w-0 items-center ${
              isCollapsed ? "justify-center" : "gap-3"
            }`}
          >
            <img
              src="/gsd-img.png"
              alt="GSD Inventory Management System logo"
              className="size-10 shrink-0 rounded-full object-cover"
            />

            {!isCollapsed && (
              <span className="min-w-0">
                <span className="block text-sm font-bold tracking-tight">
                  GSD
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  Central Warehouse Inventory
                </span>
              </span>
            )}
          </NavLink>

          {isCollapsed ? (
            <button
              type="button"
              aria-label="Expand sidebar"
              aria-controls="app-sidebar"
              aria-expanded={false}
              onClick={onToggleCollapsed}
              className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Menu size={16} aria-hidden="true" />
            </button>
          ) : (
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label="Collapse sidebar"
                aria-controls="app-sidebar"
                aria-expanded={true}
                onClick={onToggleCollapsed}
                className="hidden rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground lg:inline-flex"
              >
                <Menu size={18} aria-hidden="true" />
              </button>

              <button
                type="button"
                aria-label="Close navigation"
                onClick={onClose}
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <nav
          aria-label="Main navigation"
          className={`flex-1 overflow-y-auto py-6 ${
            isCollapsed ? "px-2" : "px-3"
          }`}
        >
          {isPending && (
            <p
              className={
                isCollapsed
                  ? "px-2 py-2 text-center text-sm text-muted-foreground"
                  : "px-3 py-2 text-sm text-muted-foreground"
              }
            >
              {isCollapsed ? "..." : "Loading menu..."}
            </p>
          )}

          {isError && (
            <div
              className={
                isCollapsed
                  ? "space-y-2 px-2 py-2 text-center"
                  : "space-y-2 px-3 py-2"
              }
            >
              <p role="alert" className="text-sm text-destructive">
                {isCollapsed ? "!" : getMenuErrorMessage(error)}
              </p>

              <button
                type="button"
                onClick={() => void refetch()}
                className="text-sm font-medium text-primary hover:underline"
              >
                Retry
              </button>
            </div>
          )}

          {!isPending && !isError && menuTree.length === 0 && (
            <p
              className={
                isCollapsed
                  ? "px-2 py-2 text-center text-sm text-muted-foreground"
                  : "px-3 py-2 text-sm text-muted-foreground"
              }
            >
              {isCollapsed
                ? "No menus"
                : "No active menu items are available."}
            </p>
          )}

          {!isPending && !isError && menuTree.length > 0 && (
            <Tooltip.Provider delay={0}>
              <div
                className={
                  isCollapsed
                    ? "flex flex-col items-center gap-2"
                    : "space-y-1"
                }
              >
                {menuTree.map((item) =>
                  isCollapsed
                    ? renderCollapsedMenuItem(item)
                    : renderMenuItem(item),
                )}
              </div>
            </Tooltip.Provider>
          )}
        </nav>

        {!isCollapsed && (
          <div className="border-t border-border px-5 py-4">
            <p className="text-xs text-muted-foreground">Inventory workspace</p>
          </div>
        )}
      </aside>
    </>
  );
}
