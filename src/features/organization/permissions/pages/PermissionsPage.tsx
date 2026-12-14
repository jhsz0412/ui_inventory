import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  KeyRound,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";

import DeletePermissionDialog from "@/features/organization/permissions/components/DeletePermissionDialog";
import EditPermissionDialog from "@/features/organization/permissions/components/EditPermissionDialog";
import PermissionDetailsDialog from "@/features/organization/permissions/components/PermissionDetailsDialog";
import PermissionForm from "@/features/organization/permissions/components/PermissionForm";
import PermissionRolesDialog from "@/features/organization/permissions/components/PermissionRolesDialog";
import { usePermissions } from "@/features/organization/permissions/hooks/use-permissions";
import type { Permission } from "@/features/organization/permissions/types/permission";
import { usePermissions as useTokenPermissions } from "@/features/auth/hooks/use-permissions";
import { ORGANIZATION_PERMISSIONS } from "@/features/organization/shared/permissions";
import StatCard from "@/features/organization/shared/components/StatCard";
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
import { cn } from "@/lib/utils";

export default function PermissionsPage() {
  const authPermissions = useTokenPermissions();
  const canManagePermissions = authPermissions.hasPermission(
    ORGANIZATION_PERMISSIONS.permissionsManage,
  );

  const [search, setSearch] = useState("");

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

  const filteredPermissions = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return permissions;

    return permissions.filter(
      (permission) =>
        permission.code.toLowerCase().includes(query) ||
        permission.name.toLowerCase().includes(query),
    );
  }, [permissions, search]);

  const hasFilters = search.trim() !== "";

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
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">IDENTITY</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Permissions
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Maintain the permission catalog used to control access.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canManagePermissions && (
            <Button onClick={openCreateDialog} className="h-10 px-4">
              <Plus className="size-4" aria-hidden="true" />
              Add permission
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => void permissionsQuery.refetch()}
            disabled={permissionsQuery.isFetching}
            className="h-10 px-4"
          >
            <RefreshCw
              className={cn(
                "size-4",
                permissionsQuery.isFetching && "animate-spin",
              )}
              aria-hidden="true"
            />
            {permissionsQuery.isFetching ? "Refreshing..." : "Refresh"}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <StatCard
          label="Total permissions"
          value={permissionsQuery.isSuccess ? permissions.length : "—"}
          icon={KeyRound}
        />
        <StatCard
          label="Matching results"
          value={permissionsQuery.isSuccess ? filteredPermissions.length : "—"}
          icon={Search}
        />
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
        <div className="border-b border-border p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-semibold">Permission catalog</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {permissionsQuery.isPending
                  ? "Loading permissions..."
                  : `${filteredPermissions.length} of ${permissions.length} permissions`}
              </p>
            </div>

            <div className="relative">
              <label htmlFor="permission-search" className="sr-only">
                Search permissions by code or name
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
                placeholder="Search code or name..."
                className="h-10 pl-9 sm:w-64"
              />
            </div>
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
                ? "Try adjusting your search."
                : "Add your first permission to start building access policies."}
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
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Code
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Name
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
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className="rounded-md bg-muted px-2 py-1 font-mono text-xs font-medium">
                        {permission.code}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {permission.name}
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
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => openDetailsDialog(permission.id)}
                          aria-label={`View details for ${permission.name}`}
                          title="View details"
                          className="text-muted-foreground"
                        >
                          <Eye className="size-4" aria-hidden="true" />
                        </Button>

                        {canManagePermissions && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openRolesDialog(permission)}
                            aria-label={`View roles assigned to ${permission.name}`}
                            title="View assigned roles"
                            className="text-muted-foreground"
                          >
                            <ShieldCheck className="size-4" aria-hidden="true" />
                          </Button>
                        )}

                        {canManagePermissions && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditDialog(permission.id)}
                            aria-label={`Edit ${permission.name}`}
                            title="Edit permission"
                            className="text-muted-foreground"
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                          </Button>
                        )}

                        {canManagePermissions && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openDeleteDialog(permission)}
                            aria-label={`Delete ${permission.name}`}
                            title="Delete permission"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {isCreateOpen && (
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
