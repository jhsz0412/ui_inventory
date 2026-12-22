import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CheckCheck,
  CircleAlert,
  KeyRound,
  LoaderCircle,
  Save,
  Search,
  ShieldCheck,
  TriangleAlert,
  X,
} from "lucide-react";

import { replaceRolePermissions } from "@/features/organization/roles/api/role-permission-api";
import {
  rolePermissionsQueryKey,
  useRolePermissions,
} from "@/features/organization/roles/hooks/use-role-permissions";
import type { Role } from "@/features/organization/roles/types/role";
import { usePermissions } from "@/features/organization/permissions/hooks/use-permissions";
import type { Permission } from "@/features/organization/permissions/types/permission";
import {
  getPermissionModuleKey,
  getPermissionModuleLabel,
} from "@/features/organization/permissions/utils/permission-utils";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type RolePermissionsDialogProps = {
  role: Role;
  onClose: () => void;
  onSaved?: (summary: RolePermissionsSaveSummary) => void;
};

export type RolePermissionsSaveSummary = {
  role: Role;
  added: number;
  removed: number;
  total: number;
};

type SaveVariables = {
  permissionIds: string[];
  addedCount: number;
  removedCount: number;
};

function setsEqual(first: Set<string>, second: Set<string>) {
  if (first.size !== second.size) return false;

  for (const value of first) {
    if (!second.has(value)) return false;
  }

  return true;
}

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 403) {
      return "You do not have permission to manage role permissions.";
    }

    if (error.status === 404) {
      return "This role could not be found. It may have been removed.";
    }

    return error.message;
  }

  return "Unable to load role permissions. Please try again.";
}

function getSaveErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 403) {
      return "You do not have permission to manage role permissions.";
    }

    if (error.status === 400) {
      return error.message || "The permission selection is invalid.";
    }

    if (error.status === 404) {
      return "The role or one of the selected permissions could not be found. Refresh and try again.";
    }

    return error.message;
  }

  return "Unable to save the role permissions. Please try again.";
}

export default function RolePermissionsDialog({
  role,
  onClose,
  onSaved,
}: RolePermissionsDialogProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState<Set<string> | null>(null);
  const [confirmingRemoval, setConfirmingRemoval] = useState(false);

  const assignedQuery = useRolePermissions(role.id);
  const permissionsQuery = usePermissions();

  const assigned = useMemo(
    () => assignedQuery.data ?? [],
    [assignedQuery.data],
  );
  const catalog = useMemo(
    () => permissionsQuery.data ?? [],
    [permissionsQuery.data],
  );

  const assignedIds = useMemo(
    () => new Set(assigned.map((permission) => permission.id)),
    [assigned],
  );

  // Until the administrator edits the selection, the checked state mirrors the
  // role's current assignments. The first edit creates an explicit draft set.
  const selected = selectedIds ?? assignedIds;
  const selectedCount = selected.size;

  const moduleOptions = useMemo(() => {
    const counts = new Map<string, { total: number; selected: number }>();

    for (const permission of catalog) {
      const key = getPermissionModuleKey(permission.code);
      const current = counts.get(key) ?? { total: 0, selected: 0 };
      current.total += 1;
      if (selected.has(permission.id)) {
        current.selected += 1;
      }
      counts.set(key, current);
    }

    return [...counts.entries()]
      .map(([key, countsForModule]) => ({
        key,
        label: getPermissionModuleLabel(key),
        total: countsForModule.total,
        selected: countsForModule.selected,
      }))
      .sort((first, second) => first.label.localeCompare(second.label));
  }, [catalog, selected]);

  const groups = useMemo(() => {
    const query = search.trim().toLowerCase();
    const grouped = new Map<string, Permission[]>();

    for (const permission of catalog) {
      const key = getPermissionModuleKey(permission.code);

      if (moduleFilter !== "all" && key !== moduleFilter) {
        continue;
      }

      const matches =
        !query ||
        [permission.code, permission.name, permission.description ?? ""].some(
          (value) => value.toLowerCase().includes(query),
        );

      if (!matches) continue;

      const permissions = grouped.get(key) ?? [];
      permissions.push(permission);
      grouped.set(key, permissions);
    }

    return [...grouped.entries()]
      .map(([key, permissions]) => ({
        key,
        label: getPermissionModuleLabel(key),
        permissions: [...permissions].sort((first, second) =>
          first.code.localeCompare(second.code),
        ),
        selectedCount: permissions.filter((permission) =>
          selected.has(permission.id),
        ).length,
      }))
      .sort((first, second) => first.label.localeCompare(second.label));
  }, [catalog, moduleFilter, search, selected]);

  const hasFilters = search.trim() !== "" || moduleFilter !== "all";

  const visiblePermissions = useMemo(
    () => groups.flatMap((group) => group.permissions),
    [groups],
  );

  const allVisibleSelected =
    visiblePermissions.length > 0 &&
    visiblePermissions.every((permission) => selected.has(permission.id));

  const removedPermissions = useMemo(
    () => assigned.filter((permission) => !selected.has(permission.id)),
    [assigned, selected],
  );

  const hasChanges = selectedIds !== null && !setsEqual(selectedIds, assignedIds);

  const saveMutation = useMutation({
    mutationFn: ({ permissionIds }: SaveVariables) =>
      replaceRolePermissions(role.id, permissionIds),
    onSuccess: async (updated, variables) => {
      queryClient.setQueryData(
        rolePermissionsQueryKey(role.id),
        updated,
      );

      await queryClient.invalidateQueries({
        queryKey: rolePermissionsQueryKey(role.id),
      });

      onSaved?.({
        role,
        added: variables.addedCount,
        removed: variables.removedCount,
        total: updated.length,
      });

      onClose();
    },
  });

  function resetConfirmation() {
    setConfirmingRemoval(false);

    if (saveMutation.isError) {
      saveMutation.reset();
    }
  }

  function togglePermission(permissionId: string, checked: boolean) {
    setSelectedIds((current) => {
      const next = new Set(current ?? assignedIds);

      if (checked) {
        next.add(permissionId);
      } else {
        next.delete(permissionId);
      }

      return next;
    });

    resetConfirmation();
  }

  function selectAllVisible() {
    setSelectedIds((current) => {
      const next = new Set(current ?? assignedIds);

      for (const permission of visiblePermissions) {
        next.add(permission.id);
      }

      return next;
    });

    resetConfirmation();
  }

  function clearSelection() {
    setSelectedIds(new Set());
    resetConfirmation();
  }

  function handleSave() {
    if (!selectedIds || saveMutation.isPending || !hasChanges) return;

    // Replacing assignments is destructive when permissions are removed, so
    // ask for explicit confirmation before sending the complete list.
    if (removedPermissions.length > 0 && !confirmingRemoval) {
      setConfirmingRemoval(true);
      return;
    }

    const addedCount = [...selectedIds].filter(
      (permissionId) => !assignedIds.has(permissionId),
    ).length;

    saveMutation.mutate({
      permissionIds: [...selectedIds],
      addedCount,
      removedCount: removedPermissions.length,
    });
  }

  const isSaving = saveMutation.isPending;
  const isLoading = assignedQuery.isPending || permissionsQuery.isPending;

  const loadError = assignedQuery.isError
    ? assignedQuery.error
    : permissionsQuery.isError
      ? permissionsQuery.error
      : null;

  const saveError = saveMutation.isError
    ? getSaveErrorMessage(saveMutation.error)
    : "";

  return (
    <Sheet
      open
      disablePointerDismissal={isSaving}
      onOpenChange={(open) => {
        if (!open && !isSaving) {
          onClose();
        }
      }}
    >
      <SheetContent showCloseButton={!isSaving} className="max-w-3xl">
        <SheetHeader>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Identity
          </p>
          <SheetTitle className="mt-1">Manage permissions</SheetTitle>
          <SheetDescription className="mt-1">
            Choose the permissions granted to the role &quot;{role.name}&quot;.
            Saving replaces the role&apos;s current permission assignments.
          </SheetDescription>
        </SheetHeader>

        <SheetBody className="space-y-5">
          <div className="flex items-start gap-4 rounded-xl border border-border bg-muted/30 p-4">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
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
            {!isLoading && !loadError && (
              <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                {selectedCount} of {catalog.length} selected
              </span>
            )}
          </div>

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
                {getLoadErrorMessage(loadError)}
              </p>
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
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="relative flex-1">
                  <label
                    htmlFor="role-permission-search"
                    className="sr-only"
                  >
                    Search permissions by code, name, or description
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
                    placeholder="Search code, name, description..."
                    className="h-10 pl-9"
                    disabled={isSaving}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={selectAllVisible}
                    disabled={
                      isSaving ||
                      visiblePermissions.length === 0 ||
                      allVisibleSelected
                    }
                    className="h-9 px-3"
                    title={
                      hasFilters
                        ? "Select all matching permissions"
                        : "Select all permissions"
                    }
                  >
                    <CheckCheck className="size-4" aria-hidden="true" />
                    Select all
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    onClick={clearSelection}
                    disabled={isSaving || selectedCount === 0}
                    className="h-9 px-3"
                  >
                    <X className="size-4" aria-hidden="true" />
                    Clear selection
                  </Button>
                </div>
              </div>

              {moduleOptions.length > 1 && (
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  aria-label="Filter permissions by module"
                >
                  <button
                    type="button"
                    aria-pressed={moduleFilter === "all"}
                    onClick={() => setModuleFilter("all")}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors",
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
                      {selectedCount}/{catalog.length}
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
                          "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors",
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
                          {moduleOption.selected}/{moduleOption.total}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {saveError && (
                <div
                  role="alert"
                  className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
                >
                  <CircleAlert
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{saveError}</span>
                </div>
              )}

              {confirmingRemoval && removedPermissions.length > 0 && (
                <div
                  role="alert"
                  className="flex gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300"
                >
                  <TriangleAlert
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-medium">
                      This save removes {removedPermissions.length} permission
                      {removedPermissions.length === 1 ? "" : "s"} from{" "}
                      {role.name}.
                    </p>
                    <p className="mt-1 text-xs">
                      Only the role assignments are removed; the permissions
                      themselves are not deleted. Removing:{" "}
                      {removedPermissions
                        .slice(0, 4)
                        .map((permission) => permission.code)
                        .join(", ")}
                      {removedPermissions.length > 4
                        ? ` +${removedPermissions.length - 4} more`
                        : ""}
                    </p>
                  </div>
                </div>
              )}

              {catalog.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center">
                  <KeyRound
                    className="mx-auto size-5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <p className="mt-3 font-medium">No permissions available</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Add permissions to the catalog before assigning them to a
                    role.
                  </p>
                </div>
              ) : groups.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border p-8 text-center">
                  <Search
                    className="mx-auto size-5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <p className="mt-3 font-medium">
                    No permissions match your filters
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Try adjusting your search or module filter.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSearch("");
                      setModuleFilter("all");
                    }}
                    className="mt-4 h-9 px-3"
                  >
                    Clear filters
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {groups.map((group) => (
                    <section
                      key={group.key}
                      className="overflow-hidden rounded-xl border border-border"
                    >
                      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-3 py-2">
                        <h3 className="text-sm font-semibold">
                          {group.label}
                        </h3>
                        <span className="text-xs text-muted-foreground">
                          {group.selectedCount} of {group.permissions.length}{" "}
                          selected
                        </span>
                      </header>

                      <ul className="divide-y divide-border">
                        {group.permissions.map((permission) => {
                          const isSelected = selected.has(permission.id);

                          return (
                            <li key={permission.id}>
                              <label
                                className={
                                  isSaving
                                    ? "flex cursor-not-allowed items-start gap-3 p-3 opacity-70"
                                    : "flex cursor-pointer items-start gap-3 p-3 hover:bg-muted/30"
                                }
                              >
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  disabled={isSaving}
                                  onChange={(event) =>
                                    togglePermission(
                                      permission.id,
                                      event.target.checked,
                                    )
                                  }
                                  className="mt-0.5 size-4 shrink-0 accent-primary"
                                />

                                <span className="min-w-0 flex-1">
                                  <span className="flex flex-wrap items-center gap-2">
                                    <span className="rounded-md bg-muted px-2 py-0.5 font-mono text-[11px] font-medium">
                                      {permission.code}
                                    </span>
                                    <span className="text-sm font-medium">
                                      {permission.name}
                                    </span>
                                  </span>
                                  <span className="mt-1 block text-xs text-muted-foreground">
                                    {permission.description ||
                                      "No description provided."}
                                  </span>
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  ))}
                </div>
              )}
            </div>
          )}
        </SheetBody>

        <SheetFooter>
          {isLoading || loadError ? (
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-10 px-4"
            >
              Close
            </Button>
          ) : confirmingRemoval && removedPermissions.length > 0 ? (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmingRemoval(false)}
                disabled={isSaving}
                className="h-10 px-4"
              >
                Keep editing
              </Button>
              <Button
                type="button"
                variant="destructive"
                onClick={handleSave}
                disabled={isSaving}
                className="h-10 px-4"
              >
                {isSaving ? (
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Save className="size-4" aria-hidden="true" />
                )}
                {isSaving
                  ? "Saving..."
                  : `Remove ${removedPermissions.length} and save`}
              </Button>
            </>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                disabled={isSaving}
                className="h-10 px-4"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSave}
                disabled={isSaving || !hasChanges}
                className="h-10 px-4"
              >
                {isSaving ? (
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Save className="size-4" aria-hidden="true" />
                )}
                {isSaving ? "Saving..." : "Save changes"}
              </Button>
            </>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
