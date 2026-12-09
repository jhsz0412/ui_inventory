import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  LoaderCircle,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  User as UserIcon,
  UserCheck,
  UserX,
} from "lucide-react";

import EditUserDialog from "@/features/organization/users/components/EditUserDialog";
import UserDetailsDialog from "@/features/organization/users/components/UserDetailsDialog";
import UserForm from "@/features/organization/users/components/UserForm";
import UserStatusDialog from "@/features/organization/users/components/UserStatusDialog";
import { useUsers } from "@/features/organization/users/hooks/use-users";
import { useEmployees } from "@/features/organization/employees/hooks/use-employees";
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
import type { User as UserType } from "@/features/organization/users/types/user";

type StatusFilter = "all" | "active" | "inactive";

const filterSelectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto";

export default function UsersPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editUserId, setEditUserId] = useState<string | null>(null);
  const [detailsUserId, setDetailsUserId] = useState<string | null>(null);
  const [statusUser, setStatusUser] = useState<UserType | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const usersQuery = useUsers();
  const employeesQuery = useEmployees();

  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);

  const filteredUsers = useMemo(() => {
    const query = search.trim().toLowerCase();

    return users.filter((user) => {
      if (statusFilter === "active" && !user.isActive) {
        return false;
      }

      if (statusFilter === "inactive" && user.isActive) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        user.userName.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query)
      );
    });
  }, [users, search, statusFilter]);

  const activeCount = useMemo(
    () => users.filter((user) => user.isActive).length,
    [users],
  );
  const inactiveCount = users.length - activeCount;
  const hasFilters = search.trim() !== "" || statusFilter !== "all";

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  const isRefreshing =
    usersQuery.isFetching || employeesQuery.isFetching;

  function openCreateDialog() {
    setIsCreateOpen(true);
  }

  function openDetailsDialog(userId: string) {
    setDetailsUserId(userId);
  }

  function openEditDialog(userId: string) {
    setDetailsUserId(null);
    setEditUserId(userId);
  }

  function openStatusDialog(user: UserType) {
    setDetailsUserId(null);
    setStatusUser(user);
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
  }

  function handleCreateSuccess() {
    setIsCreateOpen(false);
    setSuccessMessage("User created successfully.");
  }

  function handleEditSuccess() {
    setEditUserId(null);
    setSuccessMessage("User updated successfully.");
  }

  function handleStatusSuccess(isActive: boolean) {
    setStatusUser(null);
    setSuccessMessage(
      isActive
        ? "User activated successfully."
        : "User deactivated successfully.",
    );
  }

  const loadErrorMessage = usersQuery.isError
    ? usersQuery.error instanceof ApiError
      ? usersQuery.error.status === 403
        ? "You do not have permission to view users."
        : usersQuery.error.message
      : "An unexpected error occurred."
    : "";

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">ORGANIZATION</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Users</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage user accounts, credentials, and record status.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={openCreateDialog} className="h-10 px-4">
            <Plus className="size-4" aria-hidden="true" />
            Add user
          </Button>

          <Button
            type="button"
            variant="outline"
            onClick={() => void usersQuery.refetch()}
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
          label="Total users"
          value={usersQuery.isSuccess ? users.length : "—"}
          icon={UserIcon}
        />
        <StatCard
          label="Active"
          value={usersQuery.isSuccess ? activeCount : "—"}
          icon={UserCheck}
          valueClassName="text-emerald-700 dark:text-emerald-400"
        />
        <StatCard
          label="Inactive"
          value={usersQuery.isSuccess ? inactiveCount : "—"}
          icon={UserX}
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
              <h2 className="font-semibold">User directory</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {usersQuery.isPending
                  ? "Loading users..."
                  : `${filteredUsers.length} of ${users.length} users`}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative">
                <label htmlFor="user-search" className="sr-only">
                  Search users by username or email
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="user-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search username or email..."
                  className="h-10 pl-9 sm:w-64"
                />
              </div>

              <div>
                <label htmlFor="user-status-filter" className="sr-only">
                  Filter users by status
                </label>
                <select
                  id="user-status-filter"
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

        {usersQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading users...
          </div>
        ) : usersQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load users</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void usersQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <UserIcon className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters ? "No matching users" : "No users yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try adjusting your search or filters."
                : "Add your first user to start managing accounts."}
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
            ) : (
              <Button onClick={openCreateDialog} className="mt-4 h-10 px-4">
                <Plus className="size-4" aria-hidden="true" />
                Add user
              </Button>
            )}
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
                    Username
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Email
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Employee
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
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {user.userName}
                    </td>

                    <td className="px-4 py-3">
                      <a
                        href={`mailto:${user.email}`}
                        className="text-primary hover:underline"
                      >
                        {user.email}
                      </a>
                    </td>

                    <td className="px-4 py-3 text-sm text-muted-foreground">
                      {(() => {
                        const employee = employeesQuery.data?.find(
                          (e) => e.id === user.employeeId,
                        );
                        if (employee) {
                          return `${employee.employeeNumber} — ${employee.lastName}, ${employee.firstName}`;
                        }
                        if (employeesQuery.isError) {
                          return "Unavailable";
                        }
                        if (employeesQuery.isPending) {
                          return "Loading...";
                        }
                        return "—";
                      })()}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge isActive={user.isActive} />
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDateTime(user.createdUtc)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => openDetailsDialog(user.id)}
                          aria-label={`View details for ${user.userName}`}
                          title="View details"
                          className="text-muted-foreground"
                        >
                          <Eye className="size-4" aria-hidden="true" />
                        </Button>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(user.id)}
                          aria-label={`Edit ${user.userName}`}
                          title="Edit user"
                          className="text-muted-foreground"
                        >
                          <Pencil className="size-4" aria-hidden="true" />
                        </Button>

                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => openStatusDialog(user)}
                          aria-label={
                            user.isActive
                              ? `Deactivate ${user.userName}`
                              : `Activate ${user.userName}`
                          }
                          title={
                            user.isActive
                              ? "Deactivate user"
                              : "Activate user"
                          }
                          className={
                            user.isActive
                              ? "text-destructive hover:bg-destructive/10 hover:text-destructive"
                              : "text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-400"
                          }
                        >
                          <Power className="size-4" aria-hidden="true" />
                        </Button>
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
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>Add user</DialogTitle>
              <DialogDescription>
                Create a new user account. Fields marked * are required.
              </DialogDescription>
            </DialogHeader>

            <UserForm
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={handleCreateSuccess}
            />
          </DialogContent>
        </Dialog>
      )}

      {editUserId && (
        <EditUserDialog
          userId={editUserId}
          onClose={() => setEditUserId(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      {detailsUserId && (
        <UserDetailsDialog
          userId={detailsUserId}
          onClose={() => setDetailsUserId(null)}
          onEdit={openEditDialog}
          onStatusChange={openStatusDialog}
        />
      )}

      {statusUser && (
        <UserStatusDialog
          user={statusUser}
          onClose={() => setStatusUser(null)}
          onSuccess={handleStatusSuccess}
        />
      )}
    </section>
  );
}
