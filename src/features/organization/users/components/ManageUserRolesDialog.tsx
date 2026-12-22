import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CheckCheck,
  CircleAlert,
  LoaderCircle,
  Save,
  Search,
  ShieldCheck,
  TriangleAlert,
  User as UserIcon,
  X,
} from "lucide-react";

import { replaceUserRoles } from "@/features/organization/users/api/user-role-api";
import {
  userRolesQueryKey,
  useUserRoles,
} from "@/features/organization/users/hooks/use-user-roles";
import RemoveUserRoleDialog from "@/features/organization/users/components/RemoveUserRoleDialog";
import type { User } from "@/features/organization/users/types/user";
import type { Role } from "@/features/organization/roles/types/role";
import { useRoles } from "@/features/organization/roles/hooks/use-roles";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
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

type ManageUserRolesDialogProps = {
  user: User;
  onClose: () => void;
  onSaved?: (summary: UserRolesSaveSummary) => void;
};

export type UserRolesSaveSummary = {
  user: User;
  added: number;
  removed: number;
  total: number;
};

type SaveVariables = {
  roleIds: string[];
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
      return "You do not have permission to manage user roles.";
    }

    if (error.status === 404) {
      return "This user could not be found. It may have been removed.";
    }

    return error.message;
  }

  return "Unable to load the user's role assignments. Please try again.";
}

function getSaveErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 403) {
      return "You do not have permission to manage user roles.";
    }

    if (error.status === 400) {
      return error.message || "The role selection is invalid.";
    }

    if (error.status === 404) {
      return "The user or one of the selected roles could not be found. Refresh and try again.";
    }

    if (error.status === 409) {
      return error.message;
    }

    return error.message;
  }

  return "Unable to save the user's roles. Please try again.";
}

export default function ManageUserRolesDialog({
  user,
  onClose,
  onSaved,
}: ManageUserRolesDialogProps) {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string> | null>(null);
  const [confirmingRemoval, setConfirmingRemoval] = useState(false);
  const [removingRole, setRemovingRole] = useState<Role | null>(null);
  const [notice, setNotice] = useState("");

  const assignedQuery = useUserRoles(user.id);
  const rolesQuery = useRoles();

  const assigned = useMemo(
    () => assignedQuery.data ?? [],
    [assignedQuery.data],
  );
  const roles = useMemo(() => rolesQuery.data ?? [], [rolesQuery.data]);

  const assignedIds = useMemo(
    () => new Set(assigned.map((role) => role.id)),
    [assigned],
  );

  // Until the administrator edits the selection, the checked state mirrors the
  // user's current assignments. The first edit creates an explicit draft set.
  const selected = selectedIds ?? assignedIds;
  const selectedCount = selected.size;

  const filteredRoles = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return roles;

    return roles.filter(
      (role) =>
        role.name.toLowerCase().includes(query) ||
        (role.description ?? "").toLowerCase().includes(query),
    );
  }, [roles, search]);

  const allFilteredSelected =
    filteredRoles.length > 0 &&
    filteredRoles.every((role) => selected.has(role.id));

  const removedRoles = useMemo(
    () => assigned.filter((role) => !selected.has(role.id)),
    [assigned, selected],
  );

  const hasChanges = selectedIds !== null && !setsEqual(selectedIds, assignedIds);

  const saveMutation = useMutation({
    mutationFn: ({ roleIds }: SaveVariables) =>
      replaceUserRoles(user.id, roleIds),
    onSuccess: async (updated, variables) => {
      queryClient.setQueryData(userRolesQueryKey(user.id), updated);

      await queryClient.invalidateQueries({
        queryKey: userRolesQueryKey(user.id),
      });

      onSaved?.({
        user,
        added: variables.addedCount,
        removed: variables.removedCount,
        total: updated.length,
      });

      onClose();
    },
  });

  useEffect(() => {
    if (!notice) return;

    const timeoutId = window.setTimeout(() => {
      setNotice("");
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, [notice]);

  function resetConfirmation() {
    setConfirmingRemoval(false);

    if (saveMutation.isError) {
      saveMutation.reset();
    }
  }

  function toggleRole(roleId: string, checked: boolean) {
    setSelectedIds((current) => {
      const next = new Set(current ?? assignedIds);

      if (checked) {
        next.add(roleId);
      } else {
        next.delete(roleId);
      }

      return next;
    });

    resetConfirmation();
  }

  function selectAllFiltered() {
    setSelectedIds((current) => {
      const next = new Set(current ?? assignedIds);

      for (const role of filteredRoles) {
        next.add(role.id);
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

    // Replacing assignments removes roles that are unchecked, so ask for
    // explicit confirmation before sending the complete list.
    if (removedRoles.length > 0 && !confirmingRemoval) {
      setConfirmingRemoval(true);
      return;
    }

    const addedCount = [...selectedIds].filter(
      (roleId) => !assignedIds.has(roleId),
    ).length;

    saveMutation.mutate({
      roleIds: [...selectedIds],
      addedCount,
      removedCount: removedRoles.length,
    });
  }

  function handleRoleRemoved(updatedRoles: Role[], role: Role) {
    queryClient.setQueryData(userRolesQueryKey(user.id), updatedRoles);

    setSelectedIds((current) => {
      if (!current) return current;

      const next = new Set(current);
      next.delete(role.id);
      return next;
    });

    setRemovingRole(null);
    setConfirmingRemoval(false);
    setNotice(`Role "${role.name}" removed from ${user.userName}.`);

    void queryClient.invalidateQueries({
      queryKey: userRolesQueryKey(user.id),
    });
  }

  const isSaving = saveMutation.isPending;
  const isLoading = assignedQuery.isPending || rolesQuery.isPending;

  const loadError = assignedQuery.isError
    ? assignedQuery.error
    : rolesQuery.isError
      ? rolesQuery.error
      : null;

  const saveError = saveMutation.isError
    ? getSaveErrorMessage(saveMutation.error)
    : "";

  return (
    <>
      <Sheet
        open
        disablePointerDismissal={isSaving}
        onOpenChange={(open) => {
          if (!open && !isSaving) {
            onClose();
          }
        }}
      >
        <SheetContent showCloseButton={!isSaving} className="max-w-2xl">
          <SheetHeader>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              Organization
            </p>
            <SheetTitle className="mt-1">Manage roles</SheetTitle>
            <SheetDescription className="mt-1">
              Choose the roles assigned to {user.userName}. Saving replaces the
              user&apos;s current role assignments.
            </SheetDescription>
          </SheetHeader>

          <SheetBody className="space-y-5">
            <div className="flex items-start gap-4 rounded-xl border border-border bg-muted/30 p-4">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <UserIcon className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Selected user
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-2">
                  <p className="truncate text-base font-semibold">
                    {user.userName}
                  </p>
                  <StatusBadge isActive={user.isActive} />
                </div>
                <p className="mt-1 break-all text-sm text-muted-foreground">
                  {user.email}
                </p>
              </div>
              {!isLoading && !loadError && (
                <span className="shrink-0 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                  {selectedCount} of {roles.length} selected
                </span>
              )}
            </div>

            {isLoading ? (
              <div
                role="status"
                className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"
              >
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
                Loading roles...
              </div>
            ) : loadError ? (
              <div className="space-y-4 py-8 text-center">
                <p className="font-medium">Unable to load role assignments</p>
                <p className="text-sm text-muted-foreground">
                  {getLoadErrorMessage(loadError)}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    void assignedQuery.refetch();
                    void rolesQuery.refetch();
                  }}
                  className="h-10 px-4"
                >
                  Try again
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {notice && (
                  <div
                    role="status"
                    className="flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
                  >
                    <ShieldCheck
                      className="mt-0.5 size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{notice}</span>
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

                {confirmingRemoval && removedRoles.length > 0 && (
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
                        This save removes {removedRoles.length} role
                        {removedRoles.length === 1 ? "" : "s"} from{" "}
                        {user.userName}.
                      </p>
                      <p className="mt-1 text-xs">
                        Only role assignments are removed; the user account and
                        roles are not deleted. Removing:{" "}
                        {removedRoles
                          .slice(0, 4)
                          .map((role) => role.name)
                          .join(", ")}
                        {removedRoles.length > 4
                          ? ` +${removedRoles.length - 4} more`
                          : ""}
                      </p>
                    </div>
                  </div>
                )}

                <section className="rounded-xl border border-border">
                  <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
                    <h3 className="text-sm font-semibold">
                      Currently assigned roles
                    </h3>
                    <span className="text-xs text-muted-foreground">
                      {assigned.length} assigned
                    </span>
                  </header>

                  {assigned.length === 0 ? (
                    <p className="p-4 text-sm text-muted-foreground">
                      No roles are currently assigned to this user.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2 p-4">
                      {assigned.map((role) => (
                        <span
                          key={role.id}
                          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 py-1 pl-3 pr-1 text-xs font-medium"
                        >
                          {role.name}
                          <button
                            type="button"
                            onClick={() => {
                              setNotice("");
                              setRemovingRole(role);
                            }}
                            disabled={isSaving}
                            aria-label={`Remove role ${role.name} from ${user.userName}`}
                            title={`Remove ${role.name}`}
                            className="inline-flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <X className="size-3" aria-hidden="true" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </section>

                <div className="space-y-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative flex-1">
                      <label htmlFor="user-role-search" className="sr-only">
                        Search roles by name or description
                      </label>
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <Input
                        id="user-role-search"
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search roles by name or description..."
                        className="h-10 pl-9"
                        disabled={isSaving}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={selectAllFiltered}
                        disabled={
                          isSaving ||
                          filteredRoles.length === 0 ||
                          allFilteredSelected
                        }
                        className="h-9 px-3"
                        title={
                          search.trim()
                            ? "Select all matching roles"
                            : "Select all roles"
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

                  {roles.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border p-8 text-center">
                      <ShieldCheck
                        className="mx-auto size-5 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <p className="mt-3 font-medium">No roles available</p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Create roles before assigning them to users.
                      </p>
                    </div>
                  ) : filteredRoles.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border p-8 text-center">
                      <Search
                        className="mx-auto size-5 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <p className="mt-3 font-medium">
                        No roles match your search
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Try a different role name or description.
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setSearch("")}
                        className="mt-4 h-9 px-3"
                      >
                        Clear search
                      </Button>
                    </div>
                  ) : (
                    <ul className="divide-y divide-border rounded-xl border border-border">
                      {filteredRoles.map((role) => {
                        const isSelected = selected.has(role.id);

                        return (
                          <li key={role.id}>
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
                                  toggleRole(role.id, event.target.checked)
                                }
                                className="mt-0.5 size-4 shrink-0 accent-primary"
                              />

                              <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-medium">
                                    {role.name}
                                  </span>
                                  {assignedIds.has(role.id) && (
                                    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                                      Assigned
                                    </span>
                                  )}
                                </span>
                                <span className="mt-0.5 block text-xs text-muted-foreground">
                                  {role.description ||
                                    "No description provided."}
                                </span>
                              </span>
                            </label>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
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
            ) : confirmingRemoval && removedRoles.length > 0 ? (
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
                    : `Remove ${removedRoles.length} and save`}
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

      {removingRole && (
        <RemoveUserRoleDialog
          user={user}
          role={removingRole}
          onClose={() => setRemovingRole(null)}
          onRemoved={handleRoleRemoved}
        />
      )}
    </>
  );
}
