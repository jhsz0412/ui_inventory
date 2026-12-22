import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  CircleOff,
  ListChecks,
  LoaderCircle,
  Menu as MenuIcon,
  RefreshCw,
  Search,
} from "lucide-react";

import {
  assignMenuToGroup,
  getAssignedMenuItems,
  removeMenuFromGroup,
} from "@/features/menu/api/menu-api";
import MenuAssignmentBadge from "@/features/menu/components/MenuAssignmentBadge";
import MenuHierarchyCell from "@/features/menu/components/MenuHierarchyCell";
import MenuStatusBadge from "@/features/menu/components/MenuStatusBadge";
import MenuWorkspaceNav from "@/features/menu/components/MenuWorkspaceNav";
import { useMenuGroups } from "@/features/menu/hooks/use-menu-groups";
import {
  assignedMenuItemsQueryKey,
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
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type AssignmentFilter =
  | "all"
  | "assigned"
  | "unassigned"
  | "assigned-inactive";

type AssignmentVariables = {
  groupId: string;
  groupName: string;
  menuItemId: string;
  menuLabel: string;
  shouldAssign: boolean;
};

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
  const [groupSearch, setGroupSearch] = useState("");
  const [search, setSearch] = useState("");
  const [assignmentFilter, setAssignmentFilter] =
    useState<AssignmentFilter>("all");
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const groupsQuery = useMenuGroups();
  const menuQuery = useMenuCatalog();

  const groups = useMemo(() => groupsQuery.data ?? [], [groupsQuery.data]);
  const sortedGroups = useMemo(
    () =>
      [...groups].sort((a, b) => {
        if (a.isActive !== b.isActive) {
          return a.isActive ? -1 : 1;
        }

        return a.name.localeCompare(b.name);
      }),
    [groups],
  );
  const activeGroups = useMemo(
    () => sortedGroups.filter((group) => group.isActive),
    [sortedGroups],
  );
  const filteredGroups = useMemo(() => {
    const query = groupSearch.trim().toLowerCase();

    if (!query) return sortedGroups;

    return sortedGroups.filter(
      (group) =>
        group.name.toLowerCase().includes(query) ||
        group.code.toLowerCase().includes(query),
    );
  }, [groupSearch, sortedGroups]);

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
  const parentIds = useMemo(
    () => getMenuParentIds(allMenuItems),
    [allMenuItems],
  );

  const assignedCount = assignedIds.size;
  const assignedInactiveCount = assignedItems.filter(
    (item) => !item.isActive,
  ).length;
  const unassignedCount = Math.max(0, allMenuItems.length - assignedCount);

  const assignmentTabs: Array<{
    value: AssignmentFilter;
    label: string;
    count: number;
  }> = [
    { value: "all", label: "All", count: flattenedItems.length },
    { value: "assigned", label: "Assigned", count: assignedCount },
    { value: "unassigned", label: "Unassigned", count: unassignedCount },
    {
      value: "assigned-inactive",
      label: "Inactive",
      count: assignedInactiveCount,
    },
  ];

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();

    return flattenedItems.filter(({ item }) => {
      const isAssigned = assignedIds.has(item.id);

      if (assignmentFilter === "assigned" && !isAssigned) return false;
      if (assignmentFilter === "unassigned" && isAssigned) return false;
      if (
        assignmentFilter === "assigned-inactive" &&
        !(isAssigned && !item.isActive)
      ) {
        return false;
      }
      if (!query) return true;

      return [item.name, item.label, item.route ?? "", item.icon ?? ""].some(
        (value) => value.toLowerCase().includes(query),
      );
    });
  }, [assignmentFilter, assignedIds, flattenedItems, search]);

  const visibleItems = useMemo(
    () => collapseMenuRows(filteredItems, parentIds, collapsedIds),
    [collapsedIds, filteredItems, parentIds],
  );

  const hasFilters = search.trim() !== "" || assignmentFilter !== "all";
  const hasHierarchy = parentIds.size > 0;
  const allParentsCollapsed =
    hasHierarchy &&
    [...parentIds].every((parentId) => collapsedIds.has(parentId));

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
    setCollapsedIds(new Set());
    setNotice("");
    setActionError("");
  }

  function handleSearchChange(value: string) {
    setSearch(value);

    if (value.trim()) {
      setCollapsedIds(new Set());
    }
  }

  function clearFilters() {
    setSearch("");
    setAssignmentFilter("all");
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
    <section className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">SETTINGS</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Group Access
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose which menu items each employee group can see.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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

      <MenuWorkspaceNav />

      {successNotice(notice)}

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

      {!groupsQuery.isError && !menuQuery.isError && (
        <>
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

          <div className="grid gap-4 lg:grid-cols-[19rem_minmax(0,1fr)] lg:items-start">
            <aside className="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
              <div className="border-b border-border p-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-semibold">Groups</h2>
                  <span className="text-xs text-muted-foreground">
                    {groupsQuery.isSuccess
                      ? `${activeGroups.length} active`
                      : "—"}
                  </span>
                </div>
                <div className="relative mt-3">
                  <label htmlFor="menu-group-search" className="sr-only">
                    Search groups
                  </label>
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="menu-group-search"
                    type="search"
                    value={groupSearch}
                    onChange={(event) => setGroupSearch(event.target.value)}
                    placeholder="Search groups..."
                    className="h-9 pl-9"
                  />
                </div>
              </div>

              <div className="max-h-[32rem] overflow-y-auto p-2">
                {groupsQuery.isPending ? (
                  <p
                    role="status"
                    className="flex items-center justify-center gap-2 p-6 text-sm text-muted-foreground"
                  >
                    <LoaderCircle
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    Loading groups...
                  </p>
                ) : filteredGroups.length === 0 ? (
                  <p className="p-6 text-center text-sm text-muted-foreground">
                    No groups match your search.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {filteredGroups.map((group) => {
                      const isSelected = group.id === activeSelectedGroupId;
                      const isDisabled =
                        !group.isActive || assignmentMutation.isPending;

                      return (
                        <li key={group.id}>
                          <button
                            type="button"
                            onClick={() => handleGroupChange(group.id)}
                            disabled={isDisabled}
                            aria-pressed={isSelected}
                            className={cn(
                              "w-full rounded-lg px-3 py-2.5 text-left transition-colors",
                              isSelected
                                ? "bg-primary/10 text-primary"
                                : "text-foreground hover:bg-muted",
                              isDisabled && "cursor-not-allowed opacity-60",
                            )}
                          >
                            <span className="flex items-center justify-between gap-2">
                              <span className="truncate text-sm font-medium">
                                {group.name}
                              </span>
                              <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                                {group.code}
                              </span>
                            </span>
                            <span className="mt-1 block text-xs text-muted-foreground">
                              {group.isActive
                                ? "Active"
                                : "Inactive — not manageable"}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              <div className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
                Only active groups can be managed. Inactive groups are shown
                for reference.
              </div>
            </aside>

            <div className="overflow-hidden rounded-xl border border-border bg-card">
              {!activeSelectedGroupId && !isLoading ? (
                <div className="flex flex-col items-center p-12 text-center">
                  <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <MenuIcon className="size-5" aria-hidden="true" />
                  </span>
                  <p className="mt-3 font-medium">
                    Select an active group to begin
                  </p>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    Choose an active group from the list to view and change its
                    menu access.
                  </p>
                </div>
              ) : (
                <>
                  {selectedGroup && (
                    <div className="space-y-4 border-b border-border p-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-lg font-semibold">
                            {selectedGroup.name}
                          </h2>
                          <StatusBadge isActive={selectedGroup.isActive} />
                          <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs text-muted-foreground">
                            {selectedGroup.code}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">
                          Created {formatDateTime(selectedGroup.createdAtUtc)} ·{" "}
                          {assignedQuery.isSuccess
                            ? `${assignedCount} of ${flattenedItems.length} menu items assigned (${assignedInactiveCount} inactive)`
                            : "Loading assignments..."}
                        </p>
                      </div>

                      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <div className="relative sm:w-72">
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
                              onChange={(event) =>
                                handleSearchChange(event.target.value)
                              }
                              placeholder="Search menu items..."
                              className="h-10 pl-9"
                              disabled={!activeSelectedGroupId}
                            />
                          </div>

                          {hasFilters && (
                            <Button
                              type="button"
                              variant="ghost"
                              onClick={clearFilters}
                              className="h-9 self-start px-3 text-muted-foreground"
                              disabled={!activeSelectedGroupId}
                            >
                              Clear filters
                            </Button>
                          )}
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                          <div
                            className="flex flex-wrap items-center gap-1.5"
                            aria-label="Filter by assignment"
                          >
                            {assignmentTabs.map((tab) => {
                              const isSelected =
                                assignmentFilter === tab.value;

                              return (
                                <button
                                  key={tab.value}
                                  type="button"
                                  aria-pressed={isSelected}
                                  onClick={() =>
                                    setAssignmentFilter(tab.value)
                                  }
                                  disabled={!activeSelectedGroupId}
                                  className={cn(
                                    "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors",
                                    isSelected
                                      ? "border-primary/30 bg-primary/10 text-primary"
                                      : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
                                    "disabled:cursor-not-allowed disabled:opacity-50",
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
                                    {assignedQuery.isSuccess
                                      ? tab.count
                                      : "—"}
                                  </span>
                                </button>
                              );
                            })}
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
                      </div>
                    </div>
                  )}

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
                  ) : !activeSelectedGroupId ? null : assignedQuery.isError ? (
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
                            {visibleItems.map(({ item, depth }) => {
                              const isAssigned = assignedIds.has(item.id);
                              const isItemPending =
                                pendingMenuItemId === item.id;

                              return (
                                <tr key={item.id} className="hover:bg-muted/30">
                                  <td className="px-4 py-3">
                                    <MenuHierarchyCell
                                      item={item}
                                      depth={depth}
                                      hasChildren={parentIds.has(item.id)}
                                      isCollapsed={collapsedIds.has(item.id)}
                                      onToggleCollapse={() =>
                                        toggleCollapse(item.id)
                                      }
                                      collapseDisabled={
                                        assignmentMutation.isPending
                                      }
                                    />
                                  </td>

                                  <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                                    {item.route ? (
                                      <span className="font-mono text-xs">
                                        {item.route}
                                      </span>
                                    ) : (
                                      <span className="text-xs">
                                        Grouping menu
                                      </span>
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
                                            disabled={
                                              assignmentMutation.isPending
                                            }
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
                        assignment. The menu item remains in Menu Items.
                        Inactive items keep their assignments and are shown as
                        Assigned · Inactive.
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function successNotice(message: string) {
  if (!message) return null;

  return (
    <div
      role="status"
      className="flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
    >
      <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
