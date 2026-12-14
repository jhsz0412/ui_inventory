import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  CircleOff,
  Eye,
  LoaderCircle,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  UserCog,
  Users,
} from "lucide-react";

import EditGroupDialog from "@/features/organization/groups/components/EditGroupDialog";
import GroupDetailsDialog from "@/features/organization/groups/components/GroupDetailsDialog";
import GroupForm from "@/features/organization/groups/components/GroupForm";
import GroupMembersDialog from "@/features/organization/groups/components/GroupMembersDialog";
import GroupStatusDialog from "@/features/organization/groups/components/GroupStatusDialog";
import { useGroups } from "@/features/organization/groups/hooks/use-groups";
import type { Group } from "@/features/organization/groups/types/group";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { ORGANIZATION_PERMISSIONS } from "@/features/organization/shared/permissions";
import StatCard from "@/features/organization/shared/components/StatCard";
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

const filterSelectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto";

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
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">ORGANIZATION</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Groups</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage groups and the employees assigned to them.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canManageGroups && (
            <Button onClick={openCreateDialog} className="h-10 px-4">
              <Plus className="size-4" aria-hidden="true" />
              Add group
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => void groupsQuery.refetch()}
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

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Total groups"
          value={groupsQuery.isSuccess ? groups.length : "—"}
          icon={Users}
        />
        <StatCard
          label="Active"
          value={groupsQuery.isSuccess ? activeCount : "—"}
          icon={CheckCircle2}
          valueClassName="text-emerald-700 dark:text-emerald-400"
        />
        <StatCard
          label="Inactive"
          value={groupsQuery.isSuccess ? inactiveCount : "—"}
          icon={CircleOff}
          valueClassName="text-muted-foreground"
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

      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-semibold">Group directory</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {groupsQuery.isPending
                  ? "Loading groups..."
                  : `${filteredGroups.length} of ${groups.length} groups`}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative">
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
                  className="h-10 pl-9 sm:w-64"
                />
              </div>

              <div>
                <label htmlFor="group-status-filter" className="sr-only">
                  Filter groups by status
                </label>
                <select
                  id="group-status-filter"
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value as StatusFilter)
                  }
                  className={filterSelectClassName}
                >
                  <option value="all">All statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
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
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Group code
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Group name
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
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {group.code}
                    </td>

                    <td className="px-4 py-3">{group.name}</td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge isActive={group.isActive} />
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDateTime(group.createdAtUtc)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => openDetailsDialog(group.id)}
                          aria-label={`View details for ${group.name}`}
                          title="View details"
                          className="text-muted-foreground"
                        >
                          <Eye className="size-4" aria-hidden="true" />
                        </Button>

                        {canManageGroups && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openMembersDialog(group)}
                            aria-label={`Manage members of ${group.name}`}
                            title="Manage members"
                            className="text-muted-foreground"
                          >
                            <UserCog className="size-4" aria-hidden="true" />
                          </Button>
                        )}

                        {canManageGroups && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditDialog(group.id)}
                            aria-label={`Edit ${group.name}`}
                            title="Edit group"
                            className="text-muted-foreground"
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                          </Button>
                        )}

                        {canManageGroups && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openStatusDialog(group)}
                            aria-label={
                              group.isActive
                                ? `Deactivate ${group.name}`
                                : `Activate ${group.name}`
                            }
                            title={
                              group.isActive
                                ? "Deactivate group"
                                : "Activate group"
                            }
                            className={
                              group.isActive
                                ? "text-destructive hover:bg-destructive/10 hover:text-destructive"
                                : "text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-400"
                            }
                          >
                            <Power className="size-4" aria-hidden="true" />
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
