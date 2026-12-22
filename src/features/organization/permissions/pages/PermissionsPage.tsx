import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  KeyRound,
  LoaderCircle,
  Plus,
  Search,
} from "lucide-react";

import DeletePermissionDialog from "@/features/organization/permissions/components/DeletePermissionDialog";
import EditPermissionDialog from "@/features/organization/permissions/components/EditPermissionDialog";
import PermissionDetailsDialog from "@/features/organization/permissions/components/PermissionDetailsDialog";
import PermissionForm from "@/features/organization/permissions/components/PermissionForm";
import PermissionRolesDialog from "@/features/organization/permissions/components/PermissionRolesDialog";
import PermissionRowActionsMenu from "@/features/organization/permissions/components/PermissionRowActionsMenu";
import { usePermissions } from "@/features/organization/permissions/hooks/use-permissions";
import type { Permission } from "@/features/organization/permissions/types/permission";
import {
  getPermissionModuleKey,
  getPermissionModuleLabel,
} from "@/features/organization/permissions/utils/permission-utils";
import { usePermissions as useTokenPermissions } from "@/features/auth/hooks/use-permissions";
import { ORGANIZATION_PERMISSIONS } from "@/features/organization/shared/permissions";
import { formatDateTime } from "@/features/organization/shared/utils/date";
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
import IdentitySpreadsheetActions from "@/features/organization/shared/components/IdentitySpreadsheetActions";
import { cn } from "@/lib/utils";

export default function PermissionsPage() {
  const authPermissions = useTokenPermissions();
  const canManagePermissions = authPermissions.hasPermission(
    ORGANIZATION_PERMISSIONS.permissionsManage,
  );

  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editPermissionId, setEditPermissionId] = useState<string | null>(null);
  const [detailsPermissionId, setDetailsPermissionId] = useState<string | null>(
    null,
  );
  const [deletePermission, setDeletePermission] = useState<Permission | null>(
    null,
  );
  const [rolesPermission, setRolesPermission] = useState<Permission | null>(
    null,
  );
  const [successMessage, setSuccessMessage] = useState("");

  const permissionsQuery = usePermissions();
  const permissions = useMemo(
    () => permissionsQuery.data ?? [],
    [permissionsQuery.data],
  );

  const moduleOptions = useMemo(() => {
    const counts = new Map<string, number>();

    for (const permission of permissions) {
      const key = getPermissionModuleKey(permission.code);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    return [...counts.entries()]
      .map(([key, count]) => ({
        key,
        label: getPermissionModuleLabel(key),
        count,
      }))
      .sort((first, second) => first.label.localeCompare(second.label));
  }, [permissions]);

  const filteredPermissions = useMemo(() => {
    const query = search.trim().toLowerCase();

    return permissions.filter((permission) => {
      if (
        moduleFilter !== "all" &&
        getPermissionModuleKey(permission.code) !== moduleFilter
      ) {
        return false;
      }

      if (!query) return true;

      return [
        permission.code,
        permission.name,
        permission.description ?? "",
      ].some((value) => value.toLowerCase().includes(query));
    });
  }, [moduleFilter, permissions, search]);

  const hasFilters = search.trim() !== "" || moduleFilter !== "all";

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  function openCreateDialog() {
    setIsCreateOpen(true);
  }

  function openDetailsDialog(permissionId: string) {
    setDetailsPermissionId(permissionId);
  }

  function openEditDialog(permissionId: string) {
    setDetailsPermissionId(null);
    setEditPermissionId(permissionId);
  }

  function openDeleteDialog(permission: Permission) {
    setDetailsPermissionId(null);
    setDeletePermission(permission);
  }

  function openRolesDialog(permission: Permission) {
    setDetailsPermissionId(null);
    setRolesPermission(permission);
  }

  function clearFilters() {
    setSearch("");
    setModuleFilter("all");
  }

  function handleCreateSuccess() {
    setIsCreateOpen(false);
    setSuccessMessage("Permission created successfully.");
  }

  function handleEditSuccess() {
    setEditPermissionId(null);
    setSuccessMessage("Permission updated successfully.");
  }

  function handleDeleteSuccess(permission: Permission) {
    setDeletePermission(null);
    setSuccessMessage(`Permission "${permission.name}" deleted successfully.`);
  }

  const loadErrorMessage = permissionsQuery.isError
    ? permissionsQuery.error instanceof ApiError
      ? permissionsQuery.error.status === 401
        ? "Your session has expired. Please sign in again."
        : permissionsQuery.error.status === 403
          ? "You do not have permission to view permissions."
          : permissionsQuery.error.message
      : "An unexpected error occurred."
    : "";

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">IDENTITY</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Permissions
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Maintain the permission catalog used to control access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManagePermissions && (
            <Button
              type="button"
              onClick={openCreateDialog}
              className="h-10 gap-2 px-4"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add permission
            </Button>
          )}

          <IdentitySpreadsheetActions
            resource="permissions"
            search={search}
            canManage={canManagePermissions}
            onRefresh={() => void permissionsQuery.refetch()}
            isRefreshing={permissionsQuery.isFetching}
            onSuccess={setSuccessMessage}
          />
        </div>
      </div>

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      )}

      {loadErrorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <span>{loadErrorMessage}</span>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card">
        <div className="space-y-4 border-b border-border p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative sm:w-80">
                <label htmlFor="permission-search" className="sr-only">
                  Search permissions by code, name, or description
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="permission-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search code, name, description..."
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

            <p className="text-sm text-muted-foreground">
              {permissionsQuery.isPending
                ? "Loading permissions..."
                : `${filteredPermissions.length} of ${permissions.length} permissions`}
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            aria-label="Filter by permission module"
          >
            <button
              type="button"
              aria-pressed={moduleFilter === "all"}
              onClick={() => setModuleFilter("all")}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors",
                moduleFilter === "all"
                  ? "border-primary/30 bg-primary/10 text-primary"
                  : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              All modules
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[11px]",
                  moduleFilter === "all"
                    ? "bg-primary/15 text-primary"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {permissionsQuery.isSuccess ? permissions.length : "—"}
              </span>
            </button>

            {moduleOptions.map((moduleOption) => {
              const isSelected = moduleFilter === moduleOption.key;

              return (
                <button
                  key={moduleOption.key}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setModuleFilter(moduleOption.key)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors",
                    isSelected
                      ? "border-primary/30 bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {moduleOption.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[11px]",
                      isSelected
                        ? "bg-primary/15 text-primary"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {moduleOption.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {permissionsQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading permissions...
          </div>
        ) : permissionsQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load permissions</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void permissionsQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : filteredPermissions.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <KeyRound className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters ? "No matching permissions" : "No permissions yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try adjusting your search or module filter."
                : "Add your first permission to start building access policies."}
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
            ) : canManagePermissions ? (
              <Button onClick={openCreateDialog} className="mt-4 h-10 px-4">
                <Plus className="size-4" aria-hidden="true" />
                Add permission
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Permission
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Module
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
                    Date created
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
                {filteredPermissions.map((permission) => (
                  <tr key={permission.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40 text-muted-foreground">
                          <KeyRound className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">
                            {permission.name}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                            {permission.code}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                        {getPermissionModuleLabel(
                          getPermissionModuleKey(permission.code),
                        )}
                      </span>
                    </td>

                    <td className="max-w-xs px-4 py-3 text-muted-foreground">
                      <span
                        className="block truncate"
                        title={permission.description ?? undefined}
                      >
                        {permission.description || "—"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDateTime(permission.createdUtc)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex justify-end">
                        <PermissionRowActionsMenu
                          permissionLabel={permission.name}
                          canManage={canManagePermissions}
                          onViewDetails={() =>
                            openDetailsDialog(permission.id)
                          }
                          onViewRoles={() => openRolesDialog(permission)}
                          onEdit={() => openEditDialog(permission.id)}
                          onDelete={() => openDeleteDialog(permission)}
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

      {canManagePermissions && isCreateOpen && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setIsCreateOpen(false);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add permission</DialogTitle>
              <DialogDescription>
                Create a new permission. Fields marked * are required.
              </DialogDescription>
            </DialogHeader>

            <PermissionForm
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={handleCreateSuccess}
            />
          </DialogContent>
        </Dialog>
      )}

      {canManagePermissions && editPermissionId && (
        <EditPermissionDialog
          permissionId={editPermissionId}
          onClose={() => setEditPermissionId(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      {detailsPermissionId && (
        <PermissionDetailsDialog
          permissionId={detailsPermissionId}
          onClose={() => setDetailsPermissionId(null)}
          onEdit={openEditDialog}
          canEdit={canManagePermissions}
        />
      )}

      {canManagePermissions && deletePermission && (
        <DeletePermissionDialog
          permission={deletePermission}
          onClose={() => setDeletePermission(null)}
          onSuccess={handleDeleteSuccess}
        />
      )}

      {canManagePermissions && rolesPermission && (
        <PermissionRolesDialog
          permission={rolesPermission}
          onClose={() => setRolesPermission(null)}
        />
      )}
    </section>
  );
}
