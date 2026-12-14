import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  CircleOff,
  CornerDownRight,
  Info,
  Link2,
  ListChecks,
  LoaderCircle,
  Menu as MenuIcon,
  RefreshCw,
  Search,
  SquareMenu,
  Users,
} from "lucide-react";

import {
  assignMenuToGroup,
  getAssignedMenuItems,
  removeMenuFromGroup,
} from "@/features/menu/api/menu-api";
import MenuAssignmentBadge from "@/features/menu/components/MenuAssignmentBadge";
import MenuStatusBadge from "@/features/menu/components/MenuStatusBadge";
import { useMenuGroups } from "@/features/menu/hooks/use-menu-groups";
import {
  assignedMenuItemsQueryKey,
  menuItemsQueryKey,
  useMenuCatalog,
} from "@/features/menu/hooks/use-menu-items";
import { MENU_PERMISSIONS } from "@/features/menu/permissions";
import type { MenuItem } from "@/features/menu/types/menu-item";
import { flattenMenuItems } from "@/features/menu/utils/menu-utils";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import StatCard from "@/features/organization/shared/components/StatCard";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type AssignmentFilter =
  | "all"
  | "assigned"
  | "assigned-active"
  | "assigned-inactive"
  | "unassigned";

type AssignmentVariables = {
  groupId: string;
  groupName: string;
  menuItemId: string;
  menuLabel: string;
  shouldAssign: boolean;
};

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

function getApiErrorMessage(error: unknown, fallback: string) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 403) {
      return "You do not have permission to manage menu assignments.";
    }

    if (error.status === 404) {
      return error.message;
    }

    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return fallback;
}

export default function MenuGroupAssignmentsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { hasPermission } = usePermissions();
  const canUpdate = hasPermission(MENU_PERMISSIONS.update);

  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [search, setSearch] = useState("");
  const [assignmentFilter, setAssignmentFilter] =
    useState<AssignmentFilter>("all");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const groupsQuery = useMenuGroups();
  const menuQuery = useMenuCatalog();

  const groups = useMemo(() => groupsQuery.data ?? [], [groupsQuery.data]);
  const activeGroups = useMemo(
    () =>
      groups
        .filter((group) => group.isActive)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [groups],
  );

  // Only allow an active group to be selected. Inactive groups cannot be
  // queried because the API validates that the group is active.
  const activeSelectedGroupId =
    selectedGroupId && activeGroups.some((group) => group.id === selectedGroupId)
      ? selectedGroupId
      : (activeGroups[0]?.id ?? "");

  const selectedGroup =
    groups.find((group) => group.id === activeSelectedGroupId) ?? null;

  const assignedQuery = useQuery({
    queryKey: assignedMenuItemsQueryKey(activeSelectedGroupId),
    queryFn: () => getAssignedMenuItems(activeSelectedGroupId),
    enabled: Boolean(activeSelectedGroupId),
  });

  const assignedItems = useMemo(
    () => assignedQuery.data ?? [],
    [assignedQuery.data],
  );

  const assignedIds = useMemo(
    () => new Set(assignedItems.map((item) => item.id)),
    [assignedItems],
  );

  // The catalog already includes active and inactive menu items. Merge any
  // assigned items that are not yet in the cached catalog so existing
  // assignments never disappear during a refetch.
  const allMenuItems = useMemo(() => {
    const itemsById = new Map<string, MenuItem>();

    for (const item of menuQuery.data ?? []) {
      itemsById.set(item.id, item);
    }

    for (const item of assignedItems) {
      if (!itemsById.has(item.id)) {
        itemsById.set(item.id, item);
      }
    }

    return [...itemsById.values()];
  }, [menuQuery.data, assignedItems]);

  const flattenedItems = useMemo(
    () => flattenMenuItems(allMenuItems),
    [allMenuItems],
  );

  const assignedCount = assignedIds.size;
  const assignedInactiveCount = assignedItems.filter(
    (item) => !item.isActive,
  ).length;
  const unassignedCount = Math.max(0, allMenuItems.length - assignedCount);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    return flattenedItems.filter(({ item }) => {
      const isAssigned = assignedIds.has(item.id);

      if (assignmentFilter === "assigned" && !isAssigned) return false;
      if (
        assignmentFilter === "assigned-active" &&
        !(isAssigned && item.isActive)
      ) {
        return false;
      }
      if (
        assignmentFilter === "assigned-inactive" &&
        !(isAssigned && !item.isActive)
      ) {
        return false;
      }
      if (assignmentFilter === "unassigned" && isAssigned) return false;
      if (!query) return true;

      return [item.name, item.label, item.route ?? "", item.icon ?? ""].some(
        (value) => value.toLowerCase().includes(query),
      );
    });
  }, [assignmentFilter, assignedIds, flattenedItems, search]);

  const hasFilters = search.trim() !== "" || assignmentFilter !== "all";

  const assignmentMutation = useMutation({
    mutationFn: async ({
      groupId,
      menuItemId,
      shouldAssign,
    }: AssignmentVariables) => {
      if (shouldAssign) {
        await assignMenuToGroup(groupId, menuItemId);
      } else {
        await removeMenuFromGroup(groupId, menuItemId);
      }
    },

    onSuccess: async (_result, variables) => {
      setActionError("");
      setNotice(
        variables.shouldAssign
          ? `"${variables.menuLabel}" assigned to ${variables.groupName}.`
          : `"${variables.menuLabel}" removed from ${variables.groupName}. The menu item itself was not changed.`,
      );

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: assignedMenuItemsQueryKey(variables.groupId),
        }),
        queryClient.invalidateQueries({
          queryKey: menuItemsQueryKey,
        }),
      ]);
    },

    onError: async (error, variables) => {
      setNotice("");
      setActionError(
        getApiErrorMessage(error, "Unable to update the menu assignment."),
      );

      // A 409 means the assignment already exists (stale checkbox state) and
      // a 404 means it was already removed. Reload the group's assignments so
      // the UI matches the server.
      if (
        error instanceof ApiError &&
        (error.status === 409 || error.status === 404)
      ) {
        await queryClient.invalidateQueries({
          queryKey: assignedMenuItemsQueryKey(variables.groupId),
        });
      }
    },
  });

  const pendingMenuItemId = assignmentMutation.isPending
    ? (assignmentMutation.variables?.menuItemId ?? null)
    : null;

  const isLoading =
    groupsQuery.isPending ||
    menuQuery.isPending ||
    (Boolean(activeSelectedGroupId) && assignedQuery.isPending);

  const isRefreshing =
    groupsQuery.isFetching ||
    menuQuery.isFetching ||
    assignedQuery.isFetching;

  useEffect(() => {
    if (!notice) return;

    const timeoutId = window.setTimeout(() => {
      setNotice("");
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, [notice]);

  function handleGroupChange(groupId: string) {
    setSelectedGroupId(groupId);
    setSearch("");
    setAssignmentFilter("all");
    setNotice("");
    setActionError("");
  }

  function clearFilters() {
    setSearch("");
    setAssignmentFilter("all");
  }

  function refreshAll() {
    void Promise.all([
      groupsQuery.refetch(),
      menuQuery.refetch(),
      activeSelectedGroupId
        ? assignedQuery.refetch()
        : Promise.resolve(undefined),
    ]);
  }

  function toggleAssignment(item: MenuItem, shouldAssign: boolean) {
    if (!canUpdate || !activeSelectedGroupId) return;

    setNotice("");
    setActionError("");

    assignmentMutation.mutate({
      groupId: activeSelectedGroupId,
      groupName: selectedGroup?.name ?? "the group",
      menuItemId: item.id,
      menuLabel: item.label,
      shouldAssign,
    });
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">SETTINGS</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Menu Items by Group
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose which menu items each employee group can see. Users only see
            menus available to their assigned groups.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate("/settings/menu-items")}
            className="h-10 px-4"
          >
            <SquareMenu className="size-4" aria-hidden="true" />
            Manage menu items
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={refreshAll}
            disabled={isRefreshing}
            className="h-10 px-4"
          >
            <RefreshCw
              className={cn("size-4", isRefreshing && "animate-spin")}
              aria-hidden="true"
            />
            {isRefreshing ? "Refreshing..." : "Refresh"}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active groups"
          value={groupsQuery.isSuccess ? activeGroups.length : "—"}
          icon={Users}
        />
        <StatCard
          label="Catalog items"
          value={menuQuery.isSuccess ? allMenuItems.length : "—"}
          icon={ListChecks}
        />
        <StatCard
          label="Assigned to group"
          value={
            activeSelectedGroupId && assignedQuery.isSuccess
              ? assignedCount
              : "—"
          }
          icon={Link2}
          valueClassName="text-emerald-700 dark:text-emerald-400"
        />
        <StatCard
          label="Assigned but inactive"
          value={
            activeSelectedGroupId && assignedQuery.isSuccess
              ? assignedInactiveCount
              : "—"
          }
          icon={CircleOff}
          valueClassName="text-amber-700 dark:text-amber-400"
        />
      </div>

      <div className="flex gap-3 rounded-lg border border-border bg-muted/30 p-3 text-sm">
        <Info
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <div>
          <p className="font-medium">Assignments are independent of status</p>
          <p className="mt-1 text-muted-foreground">
            The catalog includes active and inactive menu items. Inactive items
            can remain assigned; deactivating a menu does not remove its group
            assignments. Only active groups can be managed.
          </p>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{notice}</span>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {actionError}
        </div>
      )}

      {groupsQuery.isError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-4"
        >
          <p className="font-medium">Unable to load groups.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {getApiErrorMessage(
              groupsQuery.error,
              "An unexpected error occurred.",
            )}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void groupsQuery.refetch()}
            className="mt-3 h-9 px-3"
          >
            Try again
          </Button>
        </div>
      )}

      {menuQuery.isError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-4"
        >
          <p className="font-medium">Unable to load menu items.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {getApiErrorMessage(
              menuQuery.error,
              "An unexpected error occurred.",
            )}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void menuQuery.refetch()}
            className="mt-3 h-9 px-3"
          >
            Try again
          </Button>
        </div>
      )}

      {!groupsQuery.isError && (
        <>
          <div className="rounded-xl border border-border bg-card p-4">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,22rem)_1fr] lg:items-end">
              <div className="space-y-2">
                <Label htmlFor="menu-group">Employee group</Label>
                <select
                  id="menu-group"
                  value={activeSelectedGroupId}
                  onChange={(event) => handleGroupChange(event.target.value)}
                  className={selectClassName}
                  disabled={groupsQuery.isPending || assignmentMutation.isPending}
                >
                  <option value="">Select an active group</option>
                  {groups.map((group) => (
                    <option
                      key={group.id}
                      value={group.id}
                      disabled={!group.isActive}
                    >
                      {group.name} ({group.code})
                      {!group.isActive ? " — Inactive" : ""}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground">
                  Only active groups can be managed. Inactive groups are shown
                  for reference.
                </p>
              </div>

              {selectedGroup ? (
                <div className="rounded-lg border border-border bg-muted/20 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-medium">{selectedGroup.name}</p>
                    <StatusBadge isActive={selectedGroup.isActive} />
                    <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                      {selectedGroup.code}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Created {formatDateTime(selectedGroup.createdAtUtc)} ·{" "}
                    {assignedQuery.isSuccess
                      ? `${assignedCount} menu item(s) assigned`
                      : "Loading assignments..."}
                  </p>
                </div>
              ) : (
                <div className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                  Select an active group to manage its menu access.
                </div>
              )}
            </div>
          </div>

          {groupsQuery.isSuccess && activeGroups.length === 0 && (
            <div
              role="alert"
              className="flex flex-col gap-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-300 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex gap-2">
                <CircleOff
                  className="mt-0.5 size-4 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-medium">No active groups available</p>
                  <p className="mt-1">
                    Activate a group before managing menu access.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/organization/groups")}
                className="h-9 px-3"
              >
                Manage groups
              </Button>
            </div>
          )}

          {!menuQuery.isError && (
            <div className="overflow-hidden rounded-xl border border-border bg-card">
              <div className="border-b border-border p-4">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <h2 className="font-semibold">Menu access</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {!activeSelectedGroupId
                        ? "Select an active group to manage its menu assignments."
                        : assignedQuery.isPending
                          ? "Loading assigned menu items..."
                          : `${assignedCount} assigned (${assignedInactiveCount} inactive) · ${unassignedCount} not assigned`}
                    </p>
                  </div>

                  <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
                    <div className="relative flex-1 sm:min-w-64">
                      <label
                        htmlFor="menu-assignment-search"
                        className="sr-only"
                      >
                        Search menu items
                      </label>
                      <Search
                        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <Input
                        id="menu-assignment-search"
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search menu items..."
                        className="h-10 pl-9"
                        disabled={!activeSelectedGroupId}
                      />
                    </div>

                    <div className="sm:w-44">
                      <Label
                        htmlFor="menu-assignment-filter"
                        className="sr-only"
                      >
                        Filter by assignment
                      </Label>
                      <select
                        id="menu-assignment-filter"
                        value={assignmentFilter}
                        onChange={(event) =>
                          setAssignmentFilter(
                            event.target.value as AssignmentFilter,
                          )
                        }
                        className={selectClassName}
                        disabled={!activeSelectedGroupId}
                      >
                        <option value="all">All assignments</option>
                        <option value="assigned">Assigned (all)</option>
                        <option value="assigned-active">
                          Assigned · Active
                        </option>
                        <option value="assigned-inactive">
                          Assigned · Inactive
                        </option>
                        <option value="unassigned">Not assigned</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {isLoading ? (
                <div
                  role="status"
                  className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
                >
                  <LoaderCircle
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                  Loading group and menu data...
                </div>
              ) : !activeSelectedGroupId ? (
                <div className="flex flex-col items-center p-12 text-center">
                  <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <MenuIcon className="size-5" aria-hidden="true" />
                  </span>
                  <p className="mt-3 font-medium">
                    Select an active group to begin
                  </p>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    Choose a group above to view and change its menu access.
                  </p>
                </div>
              ) : assignedQuery.isError ? (
                <div className="p-8 text-center">
                  <p className="font-medium">
                    Unable to load this group&apos;s assignments.
                  </p>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {getApiErrorMessage(
                      assignedQuery.error,
                      "An unexpected error occurred.",
                    )}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void assignedQuery.refetch()}
                    className="mt-4 h-9 px-3"
                  >
                    Try again
                  </Button>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="flex flex-col items-center p-12 text-center">
                  <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <ListChecks className="size-5" aria-hidden="true" />
                  </span>
                  <p className="mt-3 font-medium">
                    {hasFilters
                      ? "No menu items match these filters"
                      : "No menu items available"}
                  </p>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    {hasFilters
                      ? "Try adjusting your search or assignment filter."
                      : "The menu catalog is empty. Create a menu item first."}
                  </p>
                  {hasFilters && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={clearFilters}
                      className="mt-4 h-10 px-4"
                    >
                      Clear filters
                    </Button>
                  )}
                </div>
              ) : (
                <>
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
                            Status
                          </th>
                          <th
                            scope="col"
                            className="whitespace-nowrap px-4 py-3 text-right font-medium"
                          >
                            Assignment
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-border">
                        {filteredItems.map(({ item, depth }) => {
                          const isAssigned = assignedIds.has(item.id);
                          const isItemPending =
                            pendingMenuItemId === item.id;

                          return (
                            <tr key={item.id} className="hover:bg-muted/30">
                              <td className="px-4 py-3">
                                <div
                                  className="flex items-center gap-2"
                                  style={{
                                    paddingLeft: `${depth * 1.25}rem`,
                                  }}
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

                              <td className="whitespace-nowrap px-4 py-3">
                                <MenuStatusBadge isActive={item.isActive} />
                              </td>

                              <td className="whitespace-nowrap px-4 py-3">
                                <div className="flex items-center justify-end gap-3">
                                  {isItemPending && (
                                    <LoaderCircle
                                      className="size-4 animate-spin text-muted-foreground"
                                      aria-hidden="true"
                                    />
                                  )}

                                  <MenuAssignmentBadge
                                    isAssigned={isAssigned}
                                    isActive={item.isActive}
                                  />

                                  {canUpdate && (
                                    <label
                                      className={cn(
                                        "inline-flex items-center gap-3",
                                        assignmentMutation.isPending &&
                                          "cursor-not-allowed",
                                      )}
                                    >
                                      <input
                                        type="checkbox"
                                        role="switch"
                                        aria-label={`${
                                          isAssigned ? "Remove" : "Assign"
                                        } ${item.label}`}
                                        checked={isAssigned}
                                        disabled={assignmentMutation.isPending}
                                        onChange={(event) =>
                                          toggleAssignment(
                                            item,
                                            event.target.checked,
                                          )
                                        }
                                        className="peer sr-only"
                                      />

                                      <span
                                        aria-hidden="true"
                                        className={cn(
                                          "relative h-6 w-11 shrink-0 rounded-full bg-muted transition-colors peer-checked:bg-primary peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50",
                                          "after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-background after:shadow-sm after:transition-transform peer-checked:after:translate-x-5",
                                          assignmentMutation.isPending &&
                                            "opacity-60",
                                        )}
                                      />
                                    </label>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="border-t border-border bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
                    Removing a menu item from a group only removes the
                    assignment. The menu item remains available in Menu Items.
                  </div>
                </>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
