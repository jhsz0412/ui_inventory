import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  CircleAlert,
  KeyRound,
  LoaderCircle,
  Plus,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";

import {
  assignPermissionToRole,
  removePermissionFromRole,
} from "@/features/organization/roles/api/role-permission-api";
import {
  rolePermissionsQueryKey,
  useRolePermissions,
} from "@/features/organization/roles/hooks/use-role-permissions";
import type { Role } from "@/features/organization/roles/types/role";
import { usePermissions } from "@/features/organization/permissions/hooks/use-permissions";
import type { Permission } from "@/features/organization/permissions/types/permission";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

type RolePermissionsDialogProps = {
  role: Role;
  onClose: () => void;
};

type PermissionAction = "assign" | "remove";

function getActionErrorMessage(
  error: unknown,
  action: PermissionAction,
) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 404) {
      return "The role or permission could not be found. Refresh and try again.";
    }

    if (error.status === 403) {
      return `You do not have permission to ${action} permissions.`;
    }

    if (error.status === 409) {
      return error.message;
    }

    return error.message;
  }

  return `Unable to ${action} the permission. Please try again.`;
}

function PermissionRow({
  permission,
  action,
  disabled,
  pending,
  onAction,
}: {
  permission: Permission;
  action: PermissionAction;
  disabled: boolean;
  pending: boolean;
  onAction: (permission: Permission) => void;
}) {
  const isAssign = action === "assign";

  return (
    <li className="flex items-start gap-3 p-3">
      <div className="min-w-0 flex-1">
        <p className="break-all font-mono text-xs text-muted-foreground">
          {permission.code}
        </p>
        <p className="mt-0.5 text-sm font-medium">{permission.name}</p>
        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
          {permission.description || "No description provided."}
        </p>
      </div>

      <Button
        type="button"
        variant={isAssign ? "outline" : "destructive"}
        onClick={() => onAction(permission)}
        disabled={disabled}
        className="h-8 shrink-0 px-2.5"
        aria-label={
          isAssign
            ? `Assign ${permission.name}`
            : `Remove ${permission.name}`
        }
      >
        {pending ? (
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" />
        ) : isAssign ? (
          <Plus className="size-3.5" aria-hidden="true" />
        ) : (
          <X className="size-3.5" aria-hidden="true" />
        )}
        {isAssign ? "Assign" : "Remove"}
      </Button>
    </li>
  );
}

export default function RolePermissionsDialog({
  role,
  onClose,
}: RolePermissionsDialogProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const assignedQuery = useRolePermissions(role.id);
  const permissionsQuery = usePermissions();

  const assigned = useMemo(
    () => assignedQuery.data ?? [],
    [assignedQuery.data],
  );
  const allPermissions = useMemo(
    () => permissionsQuery.data ?? [],
    [permissionsQuery.data],
  );

  const assignedIds = useMemo(
    () => new Set(assigned.map((permission) => permission.id)),
    [assigned],
  );

  const available = useMemo(
    () =>
      allPermissions.filter(
        (permission) => !assignedIds.has(permission.id),
      ),
    [allPermissions, assignedIds],
  );

  const query = search.trim().toLowerCase();

  const filteredAssigned = useMemo(() => {
    if (!query) return assigned;

    return assigned.filter(
      (permission) =>
        permission.code.toLowerCase().includes(query) ||
        permission.name.toLowerCase().includes(query),
    );
  }, [assigned, query]);

  const filteredAvailable = useMemo(() => {
    if (!query) return available;

    return available.filter(
      (permission) =>
        permission.code.toLowerCase().includes(query) ||
        permission.name.toLowerCase().includes(query),
    );
  }, [available, query]);

  const assignMutation = useMutation({
    mutationFn: (permission: Permission) =>
      assignPermissionToRole(role.id, permission.id),
    onSuccess: async (updated, permission) => {
      queryClient.setQueryData(
        rolePermissionsQueryKey(role.id),
        updated,
      );
      await queryClient.invalidateQueries({
        queryKey: rolePermissionsQueryKey(role.id),
      });
      setSuccessMessage(
        `Permission "${permission.name}" assigned to the role.`,
      );
    },
  });

  const removeMutation = useMutation({
    mutationFn: (permission: Permission) =>
      removePermissionFromRole(role.id, permission.id),
    onSuccess: async (updated, permission) => {
      queryClient.setQueryData(
        rolePermissionsQueryKey(role.id),
        updated,
      );
      await queryClient.invalidateQueries({
        queryKey: rolePermissionsQueryKey(role.id),
      });
      setSuccessMessage(
        `Permission "${permission.name}" removed from the role.`,
      );
    },
  });

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  function handleAssign(permission: Permission) {
    removeMutation.reset();
    assignMutation.mutate(permission);
  }

  function handleRemove(permission: Permission) {
    assignMutation.reset();
    removeMutation.mutate(permission);
  }

  const isLoading =
    assignedQuery.isPending || permissionsQuery.isPending;

  const loadError = assignedQuery.isError
    ? assignedQuery.error
    : permissionsQuery.isError
      ? permissionsQuery.error
      : null;

  const loadErrorMessage = loadError
    ? loadError instanceof ApiError
      ? loadError.status === 401
        ? "Your session has expired. Please sign in again."
        : loadError.status === 403
          ? "You do not have permission to manage role permissions."
          : loadError.message
      : "Unable to load permissions. Please try again."
    : "";

  const actionError = assignMutation.isError
    ? getActionErrorMessage(assignMutation.error, "assign")
    : removeMutation.isError
      ? getActionErrorMessage(removeMutation.error, "remove")
      : "";

  const isMutating =
    assignMutation.isPending || removeMutation.isPending;

  return (
    <Dialog
      open
      disablePointerDismissal={isMutating}
      onOpenChange={(open) => {
        if (!open && !isMutating) {
          onClose();
        }
      }}
    >
      <DialogContent
        className="max-w-3xl"
        showCloseButton={!isMutating}
      >
        <DialogHeader>
          <DialogTitle>Manage permissions</DialogTitle>
          <DialogDescription>
            Assign or remove permissions for the role "{role.name}".
            Changes are applied immediately.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-start gap-4 rounded-xl border border-border bg-muted/30 p-4">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Selected role
            </p>
            <p className="mt-0.5 truncate text-base font-semibold">
              {role.name}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {role.description || "No description provided."}
            </p>
          </div>
        </div>

        <div className="relative">
          <label htmlFor="role-permission-search" className="sr-only">
            Search permissions by code or name
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="role-permission-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search permissions by code or name..."
            className="h-10 pl-9"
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

        {actionError && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{actionError}</span>
          </div>
        )}

        {isLoading ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading permissions...
          </div>
        ) : loadError ? (
          <div className="space-y-4 py-8 text-center">
            <p className="font-medium">Unable to load permissions</p>
            <p className="text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  void assignedQuery.refetch();
                  void permissionsQuery.refetch();
                }}
                className="h-10 px-4"
              >
                Try again
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={onClose}
                className="h-10 px-4"
              >
                Close
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <section className="rounded-xl border border-border">
              <header className="flex items-center justify-between gap-2 border-b border-border p-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2
                    className="size-4 text-emerald-600 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold">Assigned</h3>
                </div>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {assigned.length}
                </span>
              </header>

              {filteredAssigned.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  {query
                    ? "No matching assigned permissions."
                    : "No permissions assigned yet."}
                </p>
              ) : (
                <ul className="max-h-72 divide-y divide-border overflow-y-auto">
                  {filteredAssigned.map((permission) => (
                    <PermissionRow
                      key={permission.id}
                      permission={permission}
                      action="remove"
                      disabled={isMutating}
                      pending={
                        removeMutation.isPending &&
                        removeMutation.variables?.id === permission.id
                      }
                      onAction={handleRemove}
                    />
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-border">
              <header className="flex items-center justify-between gap-2 border-b border-border p-3">
                <div className="flex items-center gap-2">
                  <KeyRound
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold">Available</h3>
                </div>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {available.length}
                </span>
              </header>

              {filteredAvailable.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted-foreground">
                  {query
                    ? "No matching available permissions."
                    : "All permissions are already assigned."}
                </p>
              ) : (
                <ul className="max-h-72 divide-y divide-border overflow-y-auto">
                  {filteredAvailable.map((permission) => (
                    <PermissionRow
                      key={permission.id}
                      permission={permission}
                      action="assign"
                      disabled={isMutating}
                      pending={
                        assignMutation.isPending &&
                        assignMutation.variables?.id === permission.id
                      }
                      onAction={handleAssign}
                    />
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isMutating}
            className="h-10 px-4"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
