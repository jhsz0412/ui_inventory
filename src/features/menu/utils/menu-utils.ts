import type {
  FlatMenuItem,
  MenuItem,
  MenuItemNode,
} from "@/features/menu/types/menu-item";

/**
 * Normalizes a menu route so it can be compared with the browser pathname.
 * Routes created through the UI may be stored without a leading slash
 * (for example "organization/roles" instead of "/organization/roles"),
 * and may include a trailing slash, query string, or hash.
 */
export function normalizeMenuRoute(route: string): string {
  let normalized = route.trim();

  if (!normalized) {
    return "";
  }

  if (/^https?:\/\//i.test(normalized)) {
    try {
      normalized = new URL(normalized).pathname;
    } catch {
      // Keep the original value when it cannot be parsed as a URL.
    }
  }

  normalized = normalized.split(/[?#]/, 1)[0];

  if (!normalized.startsWith("/")) {
    normalized = `/${normalized}`;
  }

  normalized = normalized.replace(/\/{2,}/g, "/");

  return normalized.replace(/\/+$/, "") || "/";
}

export function buildMenuTree(items: MenuItem[]): MenuItemNode[] {
  const nodeMap = new Map<string, MenuItemNode>();

  for (const item of items) {
    if (item.isActive) {
      nodeMap.set(item.id, {
        ...item,
        children: [],
      });
    }
  }

  const roots: MenuItemNode[] = [];

  for (const node of nodeMap.values()) {
    const parentId = node.parentMenuItemId;
    const parent = parentId ? nodeMap.get(parentId) : undefined;

    if (parent && parent.id !== node.id) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  function sortNodes(nodes: MenuItemNode[]) {
    nodes.sort((a, b) => a.sortOrder - b.sortOrder);

    for (const node of nodes) {
      sortNodes(node.children);
    }
  }

  // A parent without a route is only a grouping menu. Hide it when none of its
  // visible children remain so the sidebar never shows an empty expandable
  // entry. Nodes with their own route stay visible even without children.
  function pruneEmptyGroupingMenus(nodes: MenuItemNode[]): MenuItemNode[] {
    for (const node of nodes) {
      node.children = pruneEmptyGroupingMenus(node.children);
    }

    return nodes.filter(
      (node) => Boolean(node.route) || node.children.length > 0,
    );
  }

  sortNodes(roots);

  return pruneEmptyGroupingMenus(roots);
}

export function getMenuPageTitle(
  menuItems: MenuItemNode[],
  pathname: string,
): string {
  const allItems: MenuItemNode[] = [];

  function collect(nodes: MenuItemNode[]) {
    for (const node of nodes) {
      allItems.push(node);
      collect(node.children);
    }
  }

  collect(menuItems);

  const normalizedPathname = normalizeMenuRoute(pathname);

  const matchingItem = allItems
    .map((item) => ({
      item,
      route: item.route ? normalizeMenuRoute(item.route) : null,
    }))
    .filter(
      ({ route }) =>
        route !== null &&
        (normalizedPathname === route ||
          (route !== "/" && normalizedPathname.startsWith(`${route}/`))),
    )
    .sort((a, b) => (b.route?.length ?? 0) - (a.route?.length ?? 0))[0];

  if (matchingItem) return matchingItem.item.label;
  if (normalizedPathname === "/") return "Dashboard";

  return "Page";
}

function sortMenuSiblings(items: MenuItem[]): MenuItem[] {
  return [...items].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label),
  );
}

/**
 * Flattens a flat list of menu items into hierarchy order (parents before
 * their children) and reports each item's depth. Unlike `buildMenuTree`,
 * this keeps inactive items so it can be used by the administration table.
 */
export function flattenMenuItems(items: MenuItem[]): FlatMenuItem[] {
  const itemsById = new Map(items.map((item) => [item.id, item]));
  const childrenByParentId = new Map<string, MenuItem[]>();
  const roots: MenuItem[] = [];

  for (const item of items) {
    const parentId = item.parentMenuItemId;

    if (parentId && parentId !== item.id && itemsById.has(parentId)) {
      const siblings = childrenByParentId.get(parentId) ?? [];
      siblings.push(item);
      childrenByParentId.set(parentId, siblings);
    } else {
      roots.push(item);
    }
  }

  const flattened: FlatMenuItem[] = [];
  const visited = new Set<string>();

  function visit(item: MenuItem, depth: number) {
    if (visited.has(item.id)) {
      return;
    }

    visited.add(item.id);
    flattened.push({ item, depth });

    for (const child of sortMenuSiblings(
      childrenByParentId.get(item.id) ?? [],
    )) {
      visit(child, depth + 1);
    }
  }

  for (const root of sortMenuSiblings(roots)) {
    visit(root, 0);
  }

  // Include items that are only reachable through a circular relationship so
  // the administration table never silently drops a record.
  for (const item of items) {
    visit(item, 0);
  }

  return flattened;
}

/** Returns ids of menu items that have at least one valid child. */
export function getMenuParentIds(items: MenuItem[]): Set<string> {
  const knownIds = new Set(items.map((item) => item.id));
  const parentIds = new Set<string>();

  for (const item of items) {
    if (
      item.parentMenuItemId &&
      item.parentMenuItemId !== item.id &&
      knownIds.has(item.parentMenuItemId)
    ) {
      parentIds.add(item.parentMenuItemId);
    }
  }

  return parentIds;
}

/**
 * Hides descendants of collapsed menu items while preserving hierarchy order.
 * Rows must already be flattened with `flattenMenuItems`.
 */
export function collapseMenuRows(
  rows: FlatMenuItem[],
  parentIds: Set<string>,
  collapsedIds: Set<string>,
): FlatMenuItem[] {
  if (collapsedIds.size === 0) {
    return rows;
  }

  const visible: FlatMenuItem[] = [];
  let hideDeeperThan: number | null = null;

  for (const row of rows) {
    if (hideDeeperThan !== null) {
      if (row.depth > hideDeeperThan) {
        continue;
      }

      hideDeeperThan = null;
    }

    visible.push(row);

    if (parentIds.has(row.item.id) && collapsedIds.has(row.item.id)) {
      hideDeeperThan = row.depth;
    }
  }

  return visible;
}
