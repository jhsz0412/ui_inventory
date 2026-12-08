import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  assignMenuToGroup,
  getAssignedMenuItems,
  getMenuGroups,
  getMenuItems,
  removeMenuFromGroup,
} from "@/features/menu/api/menu-api";
import { menuItemsQueryKey } from "@/features/menu/hooks/use-menu-items";
import { ApiError } from "@/services/api-error";

const groupsQueryKey = ["menu-groups"] as const;

const inputClassName =
  "h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

export default function MenuGroupAssignmentsPage() {
  const queryClient = useQueryClient();

  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const groupsQuery = useQuery({
    queryKey: groupsQueryKey,
    queryFn: getMenuGroups,
  });

  const menuQuery = useQuery({
    queryKey: menuItemsQueryKey,
    queryFn: getMenuItems,
  });

  // Use the selected group, or default to the first active group.
  // This avoids setting state inside an effect.
  const activeSelectedGroupId =
    selectedGroupId ||
    groupsQuery.data?.find((group) => group.isActive)?.id ||
    "";

  const assignedQuery = useQuery({
    queryKey: ["menu-items", "assigned-to-group", activeSelectedGroupId],
    queryFn: () => getAssignedMenuItems(activeSelectedGroupId),
    enabled: Boolean(activeSelectedGroupId),
  });

  const assignedIds = new Set(
    (assignedQuery.data ?? []).map((item) => item.id),
  );

  const searchTerm = search.trim().toLowerCase();

  const visibleItems = (menuQuery.data ?? []).filter((item) => {
    if (!searchTerm) {
      return true;
    }

    return [item.name, item.label, item.route ?? "", item.icon ?? ""].some(
      (value) => value.toLowerCase().includes(searchTerm),
    );
  });

  const assignmentMutation = useMutation({
    mutationFn: async ({
      menuItemId,
      shouldAssign,
    }: {
      menuItemId: string;
      shouldAssign: boolean;
    }) => {
      if (!activeSelectedGroupId) {
        throw new Error("Select a group first.");
      }

      if (shouldAssign) {
        await assignMenuToGroup(activeSelectedGroupId, menuItemId);
      } else {
        await removeMenuFromGroup(activeSelectedGroupId, menuItemId);
      }
    },

    onSuccess: async (_result, variables) => {
      setActionError("");
      setNotice(
        variables.shouldAssign
          ? "Menu item assigned to the group."
          : "Menu item removed from the group.",
      );

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["menu-items", "assigned-to-group", activeSelectedGroupId],
        }),
        queryClient.invalidateQueries({
          queryKey: menuItemsQueryKey,
        }),
      ]);
    },

    onError: (error) => {
      setNotice("");
      setActionError(
        error instanceof ApiError
          ? error.message
          : error instanceof Error
            ? error.message
            : "Unable to update the menu assignment.",
      );
    },
  });

  const isLoading =
    groupsQuery.isPending ||
    menuQuery.isPending ||
    (Boolean(activeSelectedGroupId) && assignedQuery.isPending);

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Menu Items by Group
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Choose which menu items each employee group can see. Users only see
          menus available to their assigned groups.
        </p>
      </div>

      {notice && (
        <div
          role="status"
          className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          {notice}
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
          className="rounded-md border border-destructive/30 p-4"
        >
          <p className="font-medium">Unable to load groups.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {groupsQuery.error instanceof Error
              ? groupsQuery.error.message
              : "An unexpected error occurred."}
          </p>
          <button
            type="button"
            onClick={() => void groupsQuery.refetch()}
            className="mt-3 h-9 rounded-md border border-border px-3 text-sm"
          >
            Try again
          </button>
        </div>
      )}

      {menuQuery.isError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 p-4"
        >
          <p className="font-medium">Unable to load menu items.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {menuQuery.error instanceof Error
              ? menuQuery.error.message
              : "An unexpected error occurred."}
          </p>
          <button
            type="button"
            onClick={() => void menuQuery.refetch()}
            className="mt-3 h-9 rounded-md border border-border px-3 text-sm"
          >
            Try again
          </button>
        </div>
      )}

      {!groupsQuery.isError && !menuQuery.isError && (
        <>
          <div className="rounded-xl border border-border bg-card p-4">
            <label
              htmlFor="menu-group"
              className="mb-2 block text-sm font-medium"
            >
              Employee group
            </label>

            <select
              id="menu-group"
              value={activeSelectedGroupId}
              onChange={(event) => {
                setSelectedGroupId(event.target.value);
                setNotice("");
                setActionError("");
              }}
              className={inputClassName}
              disabled={groupsQuery.isPending || assignmentMutation.isPending}
            >
              <option value="">Select a group</option>
              {(groupsQuery.data ?? []).map((group) => (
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

            {groupsQuery.data?.length === 0 && (
              <p className="mt-2 text-sm text-muted-foreground">
                No groups were returned by the API.
              </p>
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-semibold">Available menu items</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {activeSelectedGroupId
                    ? `${assignedIds.size} assigned menu item(s)`
                    : "Select a group to manage its assignments."}
                </p>
              </div>

              <input
                type="search"
                aria-label="Search menu items"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search menu items..."
                className={`${inputClassName} sm:max-w-xs`}
              />
            </div>

            {isLoading ? (
              <div
                role="status"
                className="p-10 text-center text-sm text-muted-foreground"
              >
                Loading group and menu data...
              </div>
            ) : !activeSelectedGroupId ? (
              <div className="p-10 text-center text-sm text-muted-foreground">
                Select an active group to see its menu assignments.
              </div>
            ) : assignedQuery.isError ? (
              <div className="p-8 text-center">
                <p className="font-medium">
                  Unable to load this group's assignments.
                </p>
                <p className="mt-2 text-sm text-muted-foreground">
                  {assignedQuery.error instanceof Error
                    ? assignedQuery.error.message
                    : "An unexpected error occurred."}
                </p>
                <button
                  type="button"
                  onClick={() => void assignedQuery.refetch()}
                  className="mt-4 h-9 rounded-md border border-border px-3 text-sm"
                >
                  Try again
                </button>
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="p-10 text-center text-sm text-muted-foreground">
                No menu items match your search or are visible to your account.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {visibleItems.map((item) => {
                  const isAssigned = assignedIds.has(item.id);

                  return (
                    <label
                      key={item.id}
                      className="flex cursor-pointer items-start gap-3 p-4 hover:bg-muted/30"
                    >
                      <input
                        type="checkbox"
                        checked={isAssigned}
                        disabled={assignmentMutation.isPending}
                        onChange={(event) => {
                          setNotice("");
                          setActionError("");
                          assignmentMutation.mutate({
                            menuItemId: item.id,
                            shouldAssign: event.target.checked,
                          });
                        }}
                        className="mt-1 size-4 accent-primary"
                      />

                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{item.label}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">
                          {item.name}
                          {item.route ? ` · ${item.route}` : " · Grouping menu"}
                        </span>
                      </span>

                      <span className="text-xs text-muted-foreground">
                        {isAssigned ? "Assigned" : "Not assigned"}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
