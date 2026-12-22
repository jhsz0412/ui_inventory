import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  LoaderCircle,
  Menu as MenuIcon,
  Plus,
  Search,
} from "lucide-react";

import DeactivateMenuItemDialog from "@/features/menu/components/DeactivateMenuItemDialog";
import MenuHierarchyCell from "@/features/menu/components/MenuHierarchyCell";
import MenuItemDetailsDialog from "@/features/menu/components/MenuItemDetailsDialog";
import MenuItemForm from "@/features/menu/components/MenuItemForm";
import MenuItemRowActionsMenu from "@/features/menu/components/MenuItemRowActionsMenu";
import MenuStatusBadge from "@/features/menu/components/MenuStatusBadge";
import MenuWorkspaceNav from "@/features/menu/components/MenuWorkspaceNav";
import ReactivateMenuItemDialog from "@/features/menu/components/ReactivateMenuItemDialog";
import {
  menuItemsQueryKey,
  useMenuCatalog,
} from "@/features/menu/hooks/use-menu-items";
import { MENU_PERMISSIONS } from "@/features/menu/permissions";
import type { MenuItem } from "@/features/menu/types/menu-item";
import {
  collapseMenuRows,
  flattenMenuItems,
  getMenuParentIds,
} from "@/features/menu/utils/menu-utils";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import SpreadsheetActions from "@/components/SpreadsheetActions";
import {
  downloadMenuTemplate,
  exportMenuWorkbook,
  importMenuWorkbook,
} from "@/features/menu/api/menu-spreadsheet-api";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "active" | "inactive";

export default function MenuItemsPage() {
  const { hasPermission } = usePermissions();

  const canRead = hasPermission(MENU_PERMISSIONS.read);
  const canCreate = hasPermission(MENU_PERMISSIONS.create);
  const canUpdate = hasPermission(MENU_PERMISSIONS.update);
  const canDelete = hasPermission(MENU_PERMISSIONS.delete);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editItem, setEditItem] = useState<MenuItem | null>(null);
  const [detailsItemId, setDetailsItemId] = useState<string | null>(null);
  const [deactivateItem, setDeactivateItem] = useState<MenuItem | null>(null);
  const [reactivateItem, setReactivateItem] = useState<MenuItem | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const menuQuery = useMenuCatalog();
  const items = useMemo(() => menuQuery.data ?? [], [menuQuery.data]);
  const flattenedItems = useMemo(() => flattenMenuItems(items), [items]);
  const parentIds = useMemo(() => getMenuParentIds(items), [items]);

  const activeCount = items.filter((item) => item.isActive).length;
  const inactiveCount = items.length - activeCount;
  const hasHierarchy = parentIds.size > 0;
  const allParentsCollapsed =
    hasHierarchy &&
    [...parentIds].every((parentId) => collapsedIds.has(parentId));

  const statusTabs: Array<{
    value: StatusFilter;
    label: string;
    count: number;
  }> = [
    { value: "all", label: "All", count: items.length },
    { value: "active", label: "Active", count: activeCount },
    { value: "inactive", label: "Inactive", count: inactiveCount },
  ];

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    return flattenedItems.filter(({ item }) => {
      if (statusFilter === "active" && !item.isActive) return false;
      if (statusFilter === "inactive" && item.isActive) return false;
      if (!query) return true;

      const parentLabel = item.parentMenuItemId
        ? (items.find((candidate) => candidate.id === item.parentMenuItemId)
            ?.label ?? "")
        : "";

      return [
        item.name,
        item.label,
        item.route ?? "",
        item.icon ?? "",
        parentLabel,
      ].some((value) => value.toLowerCase().includes(query));
    });
  }, [flattenedItems, items, search, statusFilter]);

  const visibleItems = useMemo(
    () => collapseMenuRows(filteredItems, parentIds, collapsedIds),
    [collapsedIds, filteredItems, parentIds],
  );

  const hasFilters = search.trim() !== "" || statusFilter !== "all";

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  function handleSearchChange(value: string) {
    setSearch(value);

    if (value.trim()) {
      setCollapsedIds(new Set());
    }
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
  }

  function toggleCollapse(itemId: string) {
    setCollapsedIds((current) => {
      const next = new Set(current);

      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }

      return next;
    });
  }

  function expandAll() {
    setCollapsedIds(new Set());
  }

  function collapseAll() {
    setCollapsedIds(new Set(parentIds));
  }

  function openCreateDialog() {
    setIsCreateOpen(true);
  }

  function openEditDialog(item: MenuItem) {
    setDetailsItemId(null);
    setEditItem(item);
  }

  function openDeactivateDialog(item: MenuItem) {
    setDetailsItemId(null);
    setReactivateItem(null);
    setDeactivateItem(item);
  }

  function openReactivateDialog(item: MenuItem) {
    setDetailsItemId(null);
    setDeactivateItem(null);
    setReactivateItem(item);
  }

  function handleCreated() {
    setIsCreateOpen(false);
    setSuccessMessage(
      "Menu item created and assigned to the selected access group.",
    );
  }

  function handleUpdated() {
    setEditItem(null);
    setSuccessMessage("Menu item updated successfully.");
  }

  function handleDeactivated(item: MenuItem) {
    setDeactivateItem(null);
    setSuccessMessage(
      `Menu item "${item.label}" was deactivated. Its group assignments were preserved.`,
    );
  }

  function handleReactivated(item: MenuItem) {
    setReactivateItem(null);
    setSuccessMessage(
      `Menu item "${item.label}" was reactivated. Existing group assignments are active again.`,
    );
  }

  const loadErrorMessage = menuQuery.isError
    ? menuQuery.error instanceof ApiError
      ? menuQuery.error.status === 401
        ? "Your session has expired. Please sign in again."
        : menuQuery.error.status === 403
          ? "You do not have permission to view menu items."
          : menuQuery.error.message
      : "An unexpected error occurred."
    : "";

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">SETTINGS</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Menu Items</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Maintain navigation labels, routes, hierarchy, and active status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCreate && (
            <Button
              type="button"
              onClick={openCreateDialog}
              className="h-10 gap-2 px-4"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add menu item
            </Button>
          )}

          <SpreadsheetActions
            resourceLabel="menu items"
            queryKey={menuItemsQueryKey}
            exportFile={
              canRead
                ? () => exportMenuWorkbook(search, statusFilter)
                : undefined
            }
            importFile={
              canRead && canCreate && canUpdate
                ? importMenuWorkbook
                : undefined
            }
            downloadTemplate={downloadMenuTemplate}
            instructions="Match items by Menu Name and use Parent Menu Name for the hierarchy. New items require the code of an active access group."
            fileHint="Leave Parent Menu Name blank for a root menu. Initial Group Code only applies to new items."
            onRefresh={() => void menuQuery.refetch()}
            isRefreshing={menuQuery.isFetching}
            onSuccess={setSuccessMessage}
          />
        </div>
      </div>

      <MenuWorkspaceNav />

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{successMessage}</span>
        </div>
      )}

      {loadErrorMessage && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {loadErrorMessage}
        </div>
      )}

      <div className="rounded-xl border border-border bg-card">
        <div className="space-y-4 border-b border-border p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative sm:w-80">
                <label htmlFor="menu-item-search" className="sr-only">
                  Search menu items
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="menu-item-search"
                  type="search"
                  value={search}
                  onChange={(event) =>
                    handleSearchChange(event.target.value)
                  }
                  placeholder="Search label, name, route, parent..."
                  className="h-10 pl-9"
                />
              </div>

              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={clearFilters}
                  className="h-9 self-start px-3 text-muted-foreground"
                >
                  Clear filters
                </Button>
              )}
            </div>

            {hasHierarchy && (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={expandAll}
                  disabled={collapsedIds.size === 0}
                >
                  Expand all
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={collapseAll}
                  disabled={allParentsCollapsed}
                >
                  Collapse all
                </Button>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div
              className="flex flex-wrap items-center gap-1.5"
              aria-label="Filter by menu status"
            >
              {statusTabs.map((tab) => {
                const isSelected = statusFilter === tab.value;

                return (
                  <button
                    key={tab.value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setStatusFilter(tab.value)}
                    className={cn(
                      "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors",
                      isSelected
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {tab.label}
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[11px]",
                        isSelected
                          ? "bg-primary/15 text-primary"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {menuQuery.isSuccess ? tab.count : "—"}
                    </span>
                  </button>
                );
              })}
            </div>

            <p className="text-sm text-muted-foreground">
              {menuQuery.isPending
                ? "Loading menu items..."
                : `${filteredItems.length} of ${items.length} menu items`}
            </p>
          </div>
        </div>

        {menuQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading menu items...
          </div>
        ) : menuQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load menu items</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void menuQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <MenuIcon className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters ? "No matching menu items" : "No menu items yet"}
            </p>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              {hasFilters
                ? "Try adjusting your search or status filter."
                : "Create your first menu item to start building navigation."}
            </p>
            {hasFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={clearFilters}
                className="mt-4 h-10 px-4"
              >
                Clear filters
              </Button>
            ) : canCreate ? (
              <Button onClick={openCreateDialog} className="mt-4 h-10 px-4">
                <Plus className="size-4" aria-hidden="true" />
                Add menu item
              </Button>
            ) : null}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      Menu item
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      Route
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      Sort order
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      Status
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 text-right font-medium"
                    >
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-border">
                  {visibleItems.map(({ item, depth }) => (
                    <tr key={item.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <MenuHierarchyCell
                          item={item}
                          depth={depth}
                          hasChildren={parentIds.has(item.id)}
                          isCollapsed={collapsedIds.has(item.id)}
                          onToggleCollapse={() => toggleCollapse(item.id)}
                        />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {item.route ? (
                          <span className="font-mono text-xs">
                            {item.route}
                          </span>
                        ) : (
                          <span className="text-xs">Grouping menu</span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {item.sortOrder}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <MenuStatusBadge isActive={item.isActive} />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex justify-end">
                          <MenuItemRowActionsMenu
                            itemLabel={item.label}
                            isActive={item.isActive}
                            canUpdate={canUpdate}
                            canDelete={canDelete}
                            onViewDetails={() => setDetailsItemId(item.id)}
                            onEdit={() => openEditDialog(item)}
                            onDeactivate={() => openDeactivateDialog(item)}
                            onReactivate={() => openReactivateDialog(item)}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t border-border bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
              Inactive menu items keep their group assignments. Reactivating an
              item restores visibility through those existing assignments.
            </div>
          </>
        )}
      </div>

      {canCreate && isCreateOpen && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setIsCreateOpen(false);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add menu item</DialogTitle>
              <DialogDescription>
                Create a navigation entry and assign it to an access group.
                Fields marked * are required.
              </DialogDescription>
            </DialogHeader>

            <MenuItemForm
              parentOptions={items}
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={handleCreated}
            />
          </DialogContent>
        </Dialog>
      )}

      {canUpdate && editItem && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setEditItem(null);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit menu item</DialogTitle>
              <DialogDescription>
                Update the navigation metadata and active status for this menu
                item.
              </DialogDescription>
            </DialogHeader>

            <MenuItemForm
              key={editItem.id}
              menuItem={editItem}
              parentOptions={items}
              onCancel={() => setEditItem(null)}
              onSuccess={handleUpdated}
            />
          </DialogContent>
        </Dialog>
      )}

      {detailsItemId && (
        <MenuItemDetailsDialog
          menuItemId={detailsItemId}
          menuItems={items}
          onClose={() => setDetailsItemId(null)}
          canEdit={canUpdate}
          onEdit={openEditDialog}
          onDeactivate={canDelete ? openDeactivateDialog : undefined}
          onReactivate={canUpdate ? openReactivateDialog : undefined}
        />
      )}

      {canDelete && deactivateItem && (
        <DeactivateMenuItemDialog
          menuItem={deactivateItem}
          onClose={() => setDeactivateItem(null)}
          onSuccess={handleDeactivated}
        />
      )}

      {canUpdate && reactivateItem && (
        <ReactivateMenuItemDialog
          menuItem={reactivateItem}
          onClose={() => setReactivateItem(null)}
          onSuccess={handleReactivated}
        />
      )}
    </section>
  );
}
