import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  LoaderCircle,
  Lock,
  Pencil,
  Plus,
  Tags,
  Trash2,
} from "lucide-react";

import DeleteInventoryCategoryDialog from "@/features/inventory/components/DeleteInventoryCategoryDialog";
import EditInventoryCategoryDialog from "@/features/inventory/components/EditInventoryCategoryDialog";
import InventoryCategoryDetailsDialog from "@/features/inventory/components/InventoryCategoryDetailsDialog";
import InventoryCategoryForm from "@/features/inventory/components/InventoryCategoryForm";
import { useInventoryCategories } from "@/features/inventory/hooks/use-inventory-categories";
import { INVENTORY_PERMISSIONS } from "@/features/inventory/permissions";
import type { InventoryCategory } from "@/features/inventory/types/inventory-category";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import InventorySpreadsheetActions from "@/features/inventory/components/InventorySpreadsheetActions";
import InventoryCatalogRowActions from "@/features/inventory/components/InventoryCatalogRowActions";
import InventoryCatalogToolbar, { type InventoryCatalogStatus } from "@/features/inventory/components/InventoryCatalogToolbar";

export default function InventoryCategoriesPage() {
  const { hasPermission } = usePermissions();
  const canRead = hasPermission(INVENTORY_PERMISSIONS.categoriesRead);
  const canCreate = hasPermission(INVENTORY_PERMISSIONS.categoriesCreate);
  const canUpdate = hasPermission(INVENTORY_PERMISSIONS.categoriesUpdate);
  const canDelete = hasPermission(INVENTORY_PERMISSIONS.categoriesDelete);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<InventoryCatalogStatus>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editCategoryId, setEditCategoryId] = useState<string | null>(null);
  const [detailsCategoryId, setDetailsCategoryId] = useState<string | null>(
    null,
  );
  const [categoryToDelete, setCategoryToDelete] =
    useState<InventoryCategory | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const categoriesQuery = useInventoryCategories({ enabled: canRead });
  const categories = useMemo(
    () => categoriesQuery.data ?? [],
    [categoriesQuery.data],
  );

  const filteredCategories = useMemo(() => {
    const query = search.trim().toLowerCase();

    const candidates = statusFilter === "all"
      ? categories
      : categories.filter((entry) => entry.isActive === (statusFilter === "active"));
    if (!query) return candidates;

    return candidates.filter(
      (category) =>
        category.code.toLowerCase().includes(query) ||
        category.name.toLowerCase().includes(query) ||
        (category.description ?? "").toLowerCase().includes(query),
    );
  }, [categories, search, statusFilter]);

  const activeCount = useMemo(
    () => categories.filter((category) => category.isActive).length,
    [categories],
  );
  const hasFilters = search.trim() !== "" || statusFilter !== "all";

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
  }

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  function handleCreateSuccess() {
    setIsCreateOpen(false);
    setSuccessMessage("Category created successfully.");
  }

  function handleEditSuccess() {
    setEditCategoryId(null);
    setSuccessMessage("Category updated successfully.");
  }

  function handleDeleteSuccess() {
    setCategoryToDelete(null);
    setSuccessMessage("Category deleted successfully.");
  }

  const loadErrorMessage = categoriesQuery.isError
    ? getInventoryErrorMessage(
        categoriesQuery.error,
        "Unable to load categories.",
      )
    : "";

  if (!canRead) {
    return (
      <section className="space-y-5">
        <div>
          <p className="text-sm font-medium text-primary">INVENTORY</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Inventory Categories
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the categories used to group inventory items.
          </p>
        </div>

        <div className="flex flex-col items-center rounded-xl border border-border bg-card p-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-medium">
            You do not have permission to view categories
          </p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Ask an administrator to grant the inventory.categories.read
            permission to access this page.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">INVENTORY</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Inventory Categories
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage the categories used to group inventory items.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCreate && (
            <Button type="button" onClick={() => setIsCreateOpen(true)} className="h-10 gap-2 px-4">
              <Plus className="size-4" aria-hidden="true" />
              Add category
            </Button>
          )}
          <InventorySpreadsheetActions
            resource="categories"
            filters={{ search, status: statusFilter }}
            canExport={hasPermission(INVENTORY_PERMISSIONS.categoriesRead)}
            canImport={hasPermission(INVENTORY_PERMISSIONS.categoriesRead) && canCreate && canUpdate}
            onRefresh={() => void categoriesQuery.refetch()}
            isRefreshing={categoriesQuery.isFetching}
            onSuccess={setSuccessMessage}
          />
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

      <div className="rounded-xl border border-border bg-card">
        <InventoryCatalogToolbar
          label="categories"
          placeholder="Search code, name, or description..."
          search={search}
          onSearchChange={setSearch}
          status={statusFilter}
          onStatusChange={setStatusFilter}
          total={categories.length}
          active={activeCount}
          filtered={filteredCategories.length}
          isPending={categoriesQuery.isPending}
          hasFilters={hasFilters}
          onClear={clearFilters}
        />

        {categoriesQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading categories...
          </div>
        ) : categoriesQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load categories</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void categoriesQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Tags className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters ? "No matching categories" : "No categories yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try a different code, name, or description."
                : "Add a category such as OFFICE or IT to group inventory items."}
            </p>
            {hasFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={clearFilters}
                className="mt-4 h-10 px-4"
              >
                Clear search
              </Button>
            ) : canCreate ? (
              <Button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                className="mt-4 h-10 px-4"
              >
                <Plus className="size-4" aria-hidden="true" />
                Add category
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
                    Category
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Description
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
                {filteredCategories.map((category) => (
                  <tr key={category.id} className="hover:bg-muted/30">
                    <th scope="row" className="px-4 py-3 text-left font-normal">
                      <div className="flex min-w-48 items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Tags className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium">{category.name}</p>
                          <p className="mt-0.5 font-mono text-xs text-muted-foreground">{category.code}</p>
                        </div>
                      </div>
                    </th>
                    <td
                      className="max-w-md truncate px-4 py-3 text-muted-foreground"
                      title={category.description ?? ""}
                    >
                      {category.description || "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge isActive={category.isActive} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex justify-end">
                        <InventoryCatalogRowActions
                          name={category.name}
                          onView={() => setDetailsCategoryId(category.id)}
                          actions={[
                            canUpdate && { label: "Edit category", icon: Pencil, onSelect: () => setEditCategoryId(category.id) },
                            canDelete && { label: "Delete category", icon: Trash2, destructive: true, onSelect: () => setCategoryToDelete(category) },
                          ]}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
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
              <DialogTitle>Add category</DialogTitle>
              <DialogDescription>
                Create a category to group inventory items. Fields marked * are
                required.
              </DialogDescription>
            </DialogHeader>

            <InventoryCategoryForm
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={handleCreateSuccess}
            />
          </DialogContent>
        </Dialog>
      )}

      {editCategoryId && (
        <EditInventoryCategoryDialog
          categoryId={editCategoryId}
          onClose={() => setEditCategoryId(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      {detailsCategoryId && (
        <InventoryCategoryDetailsDialog
          categoryId={detailsCategoryId}
          onClose={() => setDetailsCategoryId(null)}
        />
      )}

      {categoryToDelete && (
        <DeleteInventoryCategoryDialog
          category={categoryToDelete}
          onClose={() => setCategoryToDelete(null)}
          onSuccess={handleDeleteSuccess}
        />
      )}
    </section>
  );
}
