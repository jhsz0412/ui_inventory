import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  CornerDownRight,
  Eye,
  Info,
  LoaderCircle,
  Menu as MenuIcon,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Search,
  Settings2,
} from "lucide-react";

import DeactivateMenuItemDialog from "@/features/menu/components/DeactivateMenuItemDialog";
import MenuItemDetailsDialog from "@/features/menu/components/MenuItemDetailsDialog";
import MenuItemForm from "@/features/menu/components/MenuItemForm";
import MenuStatusBadge from "@/features/menu/components/MenuStatusBadge";
import ReactivateMenuItemDialog from "@/features/menu/components/ReactivateMenuItemDialog";
import { menuItemsQueryKey, useMenuCatalog } from "@/features/menu/hooks/use-menu-items";
import { MENU_PERMISSIONS } from "@/features/menu/permissions";
import type { MenuItem } from "@/features/menu/types/menu-item";
import { flattenMenuItems } from "@/features/menu/utils/menu-utils";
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
import { Label } from "@/components/ui/label";
import SpreadsheetActions from "@/components/SpreadsheetActions";
import {
  downloadMenuTemplate,
  exportMenuWorkbook,
  importMenuWorkbook,
} from "@/features/menu/api/menu-spreadsheet-api";

type StatusFilter = "all" | "active" | "inactive";

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30";

export default function MenuItemsPage() {
  const navigate = useNavigate();
  const { hasPermission } = usePermissions();

  const canRead = hasPermission(MENU_PERMISSIONS.read);
  const canCreate = hasPermission(MENU_PERMISSIONS.create);
  const canUpdate = hasPermission(MENU_PERMISSIONS.update);
  const canDelete = hasPermission(MENU_PERMISSIONS.delete);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editItem, setEditItem] = useState<MenuItem | null>(null);
  const [detailsItemId, setDetailsItemId] = useState<string | null>(null);
  const [deactivateItem, setDeactivateItem] = useState<MenuItem | null>(null);
  const [reactivateItem, setReactivateItem] = useState<MenuItem | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const menuQuery = useMenuCatalog();
  const items = useMemo(() => menuQuery.data ?? [], [menuQuery.data]);
  const flattenedItems = useMemo(() => flattenMenuItems(items), [items]);

  const activeCount = items.filter((item) => item.isActive).length;
  const inactiveCount = items.length - activeCount;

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

  const hasFilters = search.trim() !== "" || statusFilter !== "all";

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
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
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">SETTINGS</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Menu Items</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage application navigation menus and group visibility.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate("/settings/menu-groups")}
            className="h-10 px-4"
          >
            <Settings2 className="size-4" aria-hidden="true" />
            Manage group access
          </Button>

          <SpreadsheetActions
            resourceLabel="menu items"
            queryKey={menuItemsQueryKey}
            exportFile={canRead ? () => exportMenuWorkbook(search, statusFilter) : undefined}
            importFile={canRead && canCreate && canUpdate ? importMenuWorkbook : undefined}
            downloadTemplate={downloadMenuTemplate}
            instructions="Match items by Menu Name and use Parent Menu Name for the hierarchy. New items require the code of an active access group."
            fileHint="Leave Parent Menu Name blank for a root menu. Initial Group Code only applies to new items."
            onAdd={canCreate ? openCreateDialog : undefined}
            onRefresh={() => void menuQuery.refetch()}
            isRefreshing={menuQuery.isFetching}
            onSuccess={setSuccessMessage}
          />
        </div>
      </div>

      <div className="flex gap-3 rounded-lg border border-border bg-muted/30 p-3 text-sm">
        <Info
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <div>
          <p className="font-medium">Complete menu catalog</p>
          <p className="mt-1 text-muted-foreground">
            This catalog includes active and inactive menu items. Deactivating
            an item does not remove its group assignments; reactivating it
            restores visibility through those existing assignments. Use{" "}
            <button
              type="button"
              onClick={() => navigate("/settings/menu-groups")}
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Menu Items by Group
            </button>{" "}
            to manage assignments.
          </p>
        </div>
      </div>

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
        <div className="border-b border-border p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="font-semibold">Menu item directory</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {menuQuery.isPending
                  ? "Loading menu items..."
                  : `${filteredItems.length} of ${items.length} menu items`}
              </p>
              {menuQuery.isSuccess && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {activeCount} active · {inactiveCount} inactive
                </p>
              )}
            </div>

            <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
              <div className="relative flex-1 sm:min-w-64">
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
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search label, name, route, parent..."
                  className="h-10 pl-9"
                />
              </div>

              <div className="sm:w-40">
                <Label htmlFor="menu-item-status" className="sr-only">
                  Filter by status
                </Label>
                <select
                  id="menu-item-status"
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value as StatusFilter)
                  }
                  className={selectClassName}
                >
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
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
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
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
                    Parent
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
                {filteredItems.map(({ item, depth }) => {
                  const parentLabel = item.parentMenuItemId
                    ? (items.find(
                        (candidate) => candidate.id === item.parentMenuItemId,
                      )?.label ?? "Unknown parent")
                    : "Top-level";

                  return (
                    <tr key={item.id} className="hover:bg-muted/30">
                      <td className="px-4 py-3">
                        <div
                          className="flex items-center gap-2"
                          style={{ paddingLeft: `${depth * 1.25}rem` }}
                        >
                          {depth > 0 && (
                            <CornerDownRight
                              className="size-4 shrink-0 text-muted-foreground"
                              aria-hidden="true"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {item.label}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-muted-foreground">
                              {item.name}
                              {item.icon ? ` · ${item.icon}` : ""}
                            </p>
                          </div>
                        </div>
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
                        {parentLabel}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {item.sortOrder}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <MenuStatusBadge isActive={item.isActive} />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setDetailsItemId(item.id)}
                            aria-label={`View details for ${item.label}`}
                            title="View details"
                            className="text-muted-foreground"
                          >
                            <Eye className="size-4" aria-hidden="true" />
                          </Button>

                          {canUpdate && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditDialog(item)}
                              aria-label={`Edit ${item.label}`}
                              title="Edit menu item"
                              className="text-muted-foreground"
                            >
                              <Pencil className="size-4" aria-hidden="true" />
                            </Button>
                          )}

                          {canDelete && item.isActive && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => openDeactivateDialog(item)}
                              aria-label={`Deactivate ${item.label}`}
                              title="Deactivate menu item"
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Power className="size-4" aria-hidden="true" />
                            </Button>
                          )}

                          {canUpdate && !item.isActive && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => openReactivateDialog(item)}
                              aria-label={`Reactivate ${item.label}`}
                              title="Reactivate menu item"
                              className="text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-400"
                            >
                              <RotateCcw
                                className="size-4"
                                aria-hidden="true"
                              />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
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
          onEdit={(menuItemId) => {
            const item = items.find(
              (candidate) => candidate.id === menuItemId,
            );

            if (item) {
              openEditDialog(item);
            } else {
              setDetailsItemId(null);
            }
          }}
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
