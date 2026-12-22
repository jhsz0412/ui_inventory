import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  LoaderCircle,
  Plus,
  Search,
  Users,
} from "lucide-react";

import EditGroupDialog from "@/features/organization/groups/components/EditGroupDialog";
import GroupDetailsDialog from "@/features/organization/groups/components/GroupDetailsDialog";
import GroupForm from "@/features/organization/groups/components/GroupForm";
import GroupMembersDialog from "@/features/organization/groups/components/GroupMembersDialog";
import GroupRowActionsMenu from "@/features/organization/groups/components/GroupRowActionsMenu";
import GroupStatusDialog from "@/features/organization/groups/components/GroupStatusDialog";
import { groupsQueryKey, useGroups } from "@/features/organization/groups/hooks/use-groups";
import DirectorySpreadsheetActions from "@/features/organization/shared/components/DirectorySpreadsheetActions";
import type { Group } from "@/features/organization/groups/types/group";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { ORGANIZATION_PERMISSIONS } from "@/features/organization/shared/permissions";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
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

type StatusFilter = "all" | "active" | "inactive";

const statusTabs: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
];

export default function GroupsPage() {
  const { hasPermission } = usePermissions();
  const canManageGroups = hasPermission(ORGANIZATION_PERMISSIONS.groupsManage);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editGroupId, setEditGroupId] = useState<string | null>(null);
  const [detailsGroupId, setDetailsGroupId] = useState<string | null>(null);
  const [membersGroup, setMembersGroup] = useState<Group | null>(null);
  const [statusGroup, setStatusGroup] = useState<Group | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const groupsQuery = useGroups();

  const groups = useMemo(() => groupsQuery.data ?? [], [groupsQuery.data]);

  const filteredGroups = useMemo(() => {
    const query = search.trim().toLowerCase();

    return groups.filter((group) => {
      if (statusFilter === "active" && !group.isActive) {
        return false;
      }

      if (statusFilter === "inactive" && group.isActive) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        group.code.toLowerCase().includes(query) ||
        group.name.toLowerCase().includes(query)
      );
    });
  }, [groups, search, statusFilter]);

  const activeCount = useMemo(
    () => groups.filter((group) => group.isActive).length,
    [groups],
  );
  const inactiveCount = groups.length - activeCount;
  const statusCounts: Record<StatusFilter, number> = {
    all: groups.length,
    active: activeCount,
    inactive: inactiveCount,
  };
  const hasFilters = search.trim() !== "" || statusFilter !== "all";

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  const isRefreshing = groupsQuery.isFetching;

  function openCreateDialog() {
    setIsCreateOpen(true);
  }

  function openDetailsDialog(groupId: string) {
    setDetailsGroupId(groupId);
  }

  function openMembersDialog(group: Group) {
    setDetailsGroupId(null);
    setMembersGroup(group);
  }

  function openEditDialog(groupId: string) {
    setDetailsGroupId(null);
    setEditGroupId(groupId);
  }

  function openStatusDialog(group: Group) {
    setDetailsGroupId(null);
    setStatusGroup(group);
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
  }

  function handleCreateSuccess() {
    setIsCreateOpen(false);
    setSuccessMessage("Group created successfully.");
  }

  function handleEditSuccess() {
    setEditGroupId(null);
    setSuccessMessage("Group updated successfully.");
  }

  function handleStatusSuccess(isActive: boolean) {
    setStatusGroup(null);
    setSuccessMessage(
      isActive
        ? "Group activated successfully."
        : "Group deactivated successfully.",
    );
  }

  const loadErrorMessage = groupsQuery.isError
    ? groupsQuery.error instanceof ApiError
      ? groupsQuery.error.status === 403
        ? "You do not have permission to view groups."
        : groupsQuery.error.message
      : "An unexpected error occurred."
    : "";

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">ORGANIZATION</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Groups</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage groups and the employees assigned to them.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManageGroups && (
            <Button
              type="button"
              onClick={openCreateDialog}
              className="h-10 gap-2 px-4"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add group
            </Button>
          )}

          <DirectorySpreadsheetActions
            resource="groups"
            queryKey={groupsQueryKey}
            filters={{ search, status: statusFilter }}
            canExport={hasPermission(ORGANIZATION_PERMISSIONS.groupsRead)}
            canImport={canManageGroups}
            onRefresh={() => void groupsQuery.refetch()}
            isRefreshing={isRefreshing}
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
        <div className="space-y-4 border-b border-border p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative sm:w-80">
                <label htmlFor="group-search" className="sr-only">
                  Search groups by code or name
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="group-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search code or name..."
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
              {groupsQuery.isPending
                ? "Loading groups..."
                : `${filteredGroups.length} of ${groups.length} groups`}
            </p>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            aria-label="Filter groups by status"
          >
            {statusTabs.map((tab) => {
              const isSelected = statusFilter === tab.value;

              return (
                <button
                  key={tab.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setStatusFilter(tab.value)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors",
                    isSelected
                      ? "border-primary/30 bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground",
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
                    {groupsQuery.isSuccess ? statusCounts[tab.value] : "—"}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {groupsQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading groups...
          </div>
        ) : groupsQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load groups</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void groupsQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : filteredGroups.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Users className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters ? "No matching groups" : "No groups yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try adjusting your search or filters."
                : "Add your first group and start assigning employees."}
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
            ) : canManageGroups ? (
              <Button onClick={openCreateDialog} className="mt-4 h-10 px-4">
                <Plus className="size-4" aria-hidden="true" />
                Add group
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
                    Group
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Status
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
                {filteredGroups.map((group) => (
                  <tr key={group.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-muted/40 text-muted-foreground">
                          <Users className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{group.name}</p>
                          <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                            {group.code}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge isActive={group.isActive} />
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDateTime(group.createdAtUtc)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex justify-end">
                        <GroupRowActionsMenu
                          groupLabel={group.name}
                          isActive={group.isActive}
                          canManageGroups={canManageGroups}
                          onViewDetails={() => openDetailsDialog(group.id)}
                          onManageMembers={() => openMembersDialog(group)}
                          onEdit={() => openEditDialog(group.id)}
                          onToggleStatus={() => openStatusDialog(group)}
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

      {canManageGroups && isCreateOpen && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setIsCreateOpen(false);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add group</DialogTitle>
              <DialogDescription>
                Create a new group record. Fields marked * are required.
              </DialogDescription>
            </DialogHeader>

            <GroupForm
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={handleCreateSuccess}
            />
          </DialogContent>
        </Dialog>
      )}

      {canManageGroups && editGroupId && (
        <EditGroupDialog
          groupId={editGroupId}
          onClose={() => setEditGroupId(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      {detailsGroupId && (
        <GroupDetailsDialog
          groupId={detailsGroupId}
          onClose={() => setDetailsGroupId(null)}
          onEdit={openEditDialog}
          onStatusChange={openStatusDialog}
          onManageMembers={openMembersDialog}
          canEdit={canManageGroups}
          canChangeStatus={canManageGroups}
          canManageMembers={canManageGroups}
        />
      )}

      {canManageGroups && membersGroup && (
        <GroupMembersDialog
          group={membersGroup}
          onClose={() => setMembersGroup(null)}
        />
      )}

      {canManageGroups && statusGroup && (
        <GroupStatusDialog
          group={statusGroup}
          onClose={() => setStatusGroup(null)}
          onSuccess={handleStatusSuccess}
        />
      )}
    </section>
  );
}
