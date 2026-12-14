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
  Users,
} from "lucide-react";

import DeleteRoleDialog from "@/features/organization/roles/components/DeleteRoleDialog";
import EditRoleDialog from "@/features/organization/roles/components/EditRoleDialog";
import RoleAssignedUsersDialog from "@/features/organization/roles/components/RoleAssignedUsersDialog";
import RoleDetailsDialog from "@/features/organization/roles/components/RoleDetailsDialog";
import RoleForm from "@/features/organization/roles/components/RoleForm";
import RolePermissionsDialog, {
  type RolePermissionsSaveSummary,
} from "@/features/organization/roles/components/RolePermissionsDialog";
import { useRoles } from "@/features/organization/roles/hooks/use-roles";
import type { Role } from "@/features/organization/roles/types/role";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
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

export default function RolesPage() {
  const { hasPermission } = usePermissions();
  const canManageRoles = hasPermission(ORGANIZATION_PERMISSIONS.rolesManage);
  const canManagePermissions = hasPermission(
    ORGANIZATION_PERMISSIONS.permissionsManage,
  );
  const canManageUserRoles = hasPermission(
    ORGANIZATION_PERMISSIONS.userRolesManage,
  );

  const [search, setSearch] = useState("");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editRoleId, setEditRoleId] = useState<string | null>(null);
  const [detailsRoleId, setDetailsRoleId] = useState<string | null>(null);
  const [deleteRole, setDeleteRole] = useState<Role | null>(null);
  const [permissionsRole, setPermissionsRole] = useState<Role | null>(null);
  const [assignedUsersRole, setAssignedUsersRole] = useState<Role | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const rolesQuery = useRoles();
  const roles = useMemo(() => rolesQuery.data ?? [], [rolesQuery.data]);

  const filteredRoles = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return roles;

    return roles.filter((role) => role.name.toLowerCase().includes(query));
  }, [roles, search]);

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

  function openDetailsDialog(roleId: string) {
    setDetailsRoleId(roleId);
  }

  function openEditDialog(roleId: string) {
    setDetailsRoleId(null);
    setEditRoleId(roleId);
  }

  function openDeleteDialog(role: Role) {
    setDetailsRoleId(null);
    setDeleteRole(role);
  }

  function openPermissionsDialog(role: Role) {
    setDetailsRoleId(null);
    setPermissionsRole(role);
  }

  function openAssignedUsersDialog(role: Role) {
    setDetailsRoleId(null);
    setAssignedUsersRole(role);
  }

  function clearFilters() {
    setSearch("");
  }

  function handleCreateSuccess() {
    setIsCreateOpen(false);
    setSuccessMessage("Role created successfully.");
  }

  function handleEditSuccess() {
    setEditRoleId(null);
    setSuccessMessage("Role updated successfully.");
  }

  function handleDeleteSuccess(role: Role) {
    setDeleteRole(null);
    setSuccessMessage(`Role "${role.name}" deleted successfully.`);
  }

  function handlePermissionsSaved(summary: RolePermissionsSaveSummary) {
    const changes: string[] = [];

    if (summary.added > 0) {
      changes.push(`${summary.added} added`);
    }

    if (summary.removed > 0) {
      changes.push(`${summary.removed} removed`);
    }

    setSuccessMessage(
      `Permissions for role "${summary.role.name}" saved${
        changes.length > 0 ? ` (${changes.join(", ")})` : ""
      }. ${summary.total} permission${summary.total === 1 ? "" : "s"} assigned.`,
    );
  }

  const loadErrorMessage = rolesQuery.isError
    ? rolesQuery.error instanceof ApiError
      ? rolesQuery.error.status === 401
        ? "Your session has expired. Please sign in again."
        : rolesQuery.error.status === 403
          ? "You do not have permission to view roles."
          : rolesQuery.error.message
      : "An unexpected error occurred."
    : "";

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">IDENTITY</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Roles</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Define roles and control which permissions each role grants.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canManageRoles && (
            <Button onClick={openCreateDialog} className="h-10 px-4">
              <Plus className="size-4" aria-hidden="true" />
              Add role
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => void rolesQuery.refetch()}
            disabled={rolesQuery.isFetching}
            className="h-10 px-4"
          >
            <RefreshCw
              className={cn(
                "size-4",
                rolesQuery.isFetching && "animate-spin",
              )}
              aria-hidden="true"
            />
            {rolesQuery.isFetching ? "Refreshing..." : "Refresh"}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <StatCard
          label="Total roles"
          value={rolesQuery.isSuccess ? roles.length : "—"}
          icon={ShieldCheck}
        />
        <StatCard
          label="Matching results"
          value={rolesQuery.isSuccess ? filteredRoles.length : "—"}
          icon={Search}
        />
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
          className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <span>{loadErrorMessage}</span>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-semibold">Role directory</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {rolesQuery.isPending
                  ? "Loading roles..."
                  : `${filteredRoles.length} of ${roles.length} roles`}
              </p>
            </div>

            <div className="relative">
              <label htmlFor="role-search" className="sr-only">
                Search roles by name
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="role-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search roles by name..."
                className="h-10 pl-9 sm:w-64"
              />
            </div>
          </div>
        </div>

        {rolesQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading roles...
          </div>
        ) : rolesQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load roles</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void rolesQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : filteredRoles.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters ? "No matching roles" : "No roles yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try adjusting your search."
                : "Add your first role to start assigning permissions."}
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
            ) : canManageRoles ? (
              <Button onClick={openCreateDialog} className="mt-4 h-10 px-4">
                <Plus className="size-4" aria-hidden="true" />
                Add role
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
                {filteredRoles.map((role) => (
                  <tr key={role.id} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {role.name}
                    </td>

                    <td className="max-w-xs px-4 py-3 text-muted-foreground">
                      <span
                        className="block truncate"
                        title={role.description ?? undefined}
                      >
                        {role.description || "—"}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDateTime(role.createdUtc)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => openDetailsDialog(role.id)}
                          aria-label={`View details for ${role.name}`}
                          title="View details"
                          className="text-muted-foreground"
                        >
                          <Eye className="size-4" aria-hidden="true" />
                        </Button>

                        {canManageRoles && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditDialog(role.id)}
                            aria-label={`Edit ${role.name}`}
                            title="Edit role"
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
                            onClick={() => openPermissionsDialog(role)}
                            aria-label={`Manage permissions for ${role.name}`}
                            title="Manage permissions"
                            className="text-muted-foreground"
                          >
                            <KeyRound className="size-4" aria-hidden="true" />
                          </Button>
                        )}

                        {canManageUserRoles && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openAssignedUsersDialog(role)}
                            aria-label={`View assigned users for ${role.name}`}
                            title="View assigned users"
                            className="text-muted-foreground"
                          >
                            <Users className="size-4" aria-hidden="true" />
                          </Button>
                        )}

                        {canManageRoles && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openDeleteDialog(role)}
                            aria-label={`Delete ${role.name}`}
                            title="Delete role"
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
              <DialogTitle>Add role</DialogTitle>
              <DialogDescription>
                Create a new role. Fields marked * are required.
              </DialogDescription>
            </DialogHeader>

            <RoleForm
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={handleCreateSuccess}
            />
          </DialogContent>
        </Dialog>
      )}

      {canManageRoles && editRoleId && (
        <EditRoleDialog
          roleId={editRoleId}
          onClose={() => setEditRoleId(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      {detailsRoleId && (
        <RoleDetailsDialog
          roleId={detailsRoleId}
          onClose={() => setDetailsRoleId(null)}
          onEdit={openEditDialog}
          onManagePermissions={openPermissionsDialog}
          canEdit={canManageRoles}
          canManagePermissions={canManagePermissions}
        />
      )}

      {canManageRoles && deleteRole && (
        <DeleteRoleDialog
          role={deleteRole}
          onClose={() => setDeleteRole(null)}
          onSuccess={handleDeleteSuccess}
        />
      )}

      {canManagePermissions && permissionsRole && (
        <RolePermissionsDialog
          role={permissionsRole}
          onClose={() => setPermissionsRole(null)}
          onSaved={handlePermissionsSaved}
        />
      )}

      {canManageUserRoles && assignedUsersRole && (
        <RoleAssignedUsersDialog
          role={assignedUsersRole}
          onClose={() => setAssignedUsersRole(null)}
        />
      )}
    </section>
  );
}
