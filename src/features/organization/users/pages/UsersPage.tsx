import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  BriefcaseBusiness,
  CheckCircle2,
  Eye,
  LoaderCircle,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  ShieldCheck,
  User as UserIcon,
  UserCheck,
  UserX,
} from "lucide-react";

import EditUserDialog from "@/features/organization/users/components/EditUserDialog";
import ManageUserRolesDialog, {
  type UserRolesSaveSummary,
} from "@/features/organization/users/components/ManageUserRolesDialog";
import UserDetailsDialog from "@/features/organization/users/components/UserDetailsDialog";
import UserForm from "@/features/organization/users/components/UserForm";
import UserStatusDialog from "@/features/organization/users/components/UserStatusDialog";
import EmployeeImage from "@/features/organization/employees/components/EmployeeImage";
import { getEmployeeInitials } from "@/features/organization/employees/utils/employee-utils";
import { useUsers } from "@/features/organization/users/hooks/use-users";
import { useEmployees } from "@/features/organization/employees/hooks/use-employees";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { ORGANIZATION_PERMISSIONS } from "@/features/organization/shared/permissions";
import StatCard from "@/features/organization/shared/components/StatCard";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { AccountAccessBadge } from "@/features/organization/shared/components/AccountStatusBadge";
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
  const { hasPermission } = usePermissions();
  const canManageUsers = hasPermission(ORGANIZATION_PERMISSIONS.usersManage);
  const canManageUserRoles = hasPermission(
    ORGANIZATION_PERMISSIONS.userRolesManage,
  );

  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const linkedDetailsUserId = searchParams.get("userId");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editUserId, setEditUserId] = useState<string | null>(null);
  const [selectedDetailsUserId, setSelectedDetailsUserId] = useState<
    string | null
  >(null);
  const [statusUser, setStatusUser] = useState<UserType | null>(null);
  const [rolesUser, setRolesUser] = useState<UserType | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const detailsUserId = selectedDetailsUserId ?? linkedDetailsUserId;

  const usersQuery = useUsers();
  const employeesQuery = useEmployees();

  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data]);

  const employeesById = useMemo(
    () =>
      new Map(
        (employeesQuery.data ?? []).map((employee) => [
          employee.id,
          employee,
        ]),
      ),
    [employeesQuery.data],
  );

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

      const employee = employeesById.get(user.employeeId);
      const employeeText = employee
        ? `${employee.employeeNumber} ${employee.firstName} ${employee.lastName} ${employee.middleName ?? ""}`.toLowerCase()
        : "";

      return (
        user.userName.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        employeeText.includes(query)
      );
    });
  }, [users, employeesById, search, statusFilter]);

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

  function clearLinkedDetailsParam() {
    if (!searchParams.has("userId")) return;

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("userId");
    setSearchParams(nextParams, { replace: true });
  }

  function openCreateDialog() {
    setIsCreateOpen(true);
  }

  function openDetailsDialog(userId: string) {
    setSelectedDetailsUserId(userId);
  }

  function closeDetailsDialog() {
    setSelectedDetailsUserId(null);
    clearLinkedDetailsParam();
  }

  function openEditDialog(userId: string) {
    closeDetailsDialog();
    setEditUserId(userId);
  }

  function openStatusDialog(user: UserType) {
    closeDetailsDialog();
    setStatusUser(user);
  }

  function openRolesDialog(user: UserType) {
    closeDetailsDialog();
    setStatusUser(null);
    setRolesUser(user);
  }

  function viewEmployeeRecord(employeeId: string) {
    navigate(
      `/organization/employees?employeeId=${encodeURIComponent(employeeId)}`,
    );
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
    const linkedEmployee = statusUser
      ? employeesById.get(statusUser.employeeId)
      : null;

    setStatusUser(null);
    setSuccessMessage(
      isActive
        ? linkedEmployee && !linkedEmployee.isActive
          ? "User activated. Sign-in remains blocked because the linked employee is inactive."
          : "User activated successfully."
        : "User deactivated successfully. The employee record was not changed.",
    );
  }

  function handleRolesSaved(summary: UserRolesSaveSummary) {
    const changes: string[] = [];

    if (summary.added > 0) {
      changes.push(`${summary.added} added`);
    }

    if (summary.removed > 0) {
      changes.push(`${summary.removed} removed`);
    }

    setSuccessMessage(
      `Roles for "${summary.user.userName}" saved${
        changes.length > 0 ? ` (${changes.join(", ")})` : ""
      }. ${summary.total} role${summary.total === 1 ? "" : "s"} assigned.`,
    );
  }

  const loadErrorMessage = usersQuery.isError
    ? usersQuery.error instanceof ApiError
      ? usersQuery.error.status === 403
        ? "You do not have permission to view users."
        : usersQuery.error.message
      : "An unexpected error occurred."
    : "";

  const employeeLookupUnavailable =
    employeesQuery.isError && !employeesQuery.data;

  const employeeLookupError = employeeLookupUnavailable
    ? employeesQuery.error instanceof ApiError &&
      employeesQuery.error.status === 403
      ? "You do not have permission to view employee records, so linked employee information is hidden."
      : employeesQuery.error instanceof ApiError
        ? employeesQuery.error.message
        : "Employee information could not be loaded."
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
          {canManageUsers && (
            <Button onClick={openCreateDialog} className="h-10 px-4">
              <Plus className="size-4" aria-hidden="true" />
              Add user
            </Button>
          )}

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

      {employeeLookupError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between dark:text-amber-300"
        >
          <span>{employeeLookupError}</span>
          <Button
            type="button"
            variant="outline"
            onClick={() => void employeesQuery.refetch()}
            className="h-9 shrink-0 px-3"
          >
            Retry
          </Button>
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
                  Search users by username, email, or employee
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
                  placeholder="Search username, email, or employee..."
                  className="h-10 pl-9 sm:w-64"
                />
              </div>

              <div>
                <label htmlFor="user-status-filter" className="sr-only">
                  Filter users by user account status
                </label>
                <select
                  id="user-status-filter"
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value as StatusFilter)
                  }
                  className={filterSelectClassName}
                >
                  <option value="all">All user statuses</option>
                  <option value="active">Active users</option>
                  <option value="inactive">Inactive users</option>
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
            ) : canManageUsers ? (
              <Button onClick={openCreateDialog} className="mt-4 h-10 px-4">
                <Plus className="size-4" aria-hidden="true" />
                Add user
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
                    Linked employee
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    User status
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Employee status
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Access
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
                {filteredUsers.map((user) => {
                  const employee = employeesById.get(user.employeeId);

                  return (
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

                      <td className="px-4 py-3">
                        {employee ? (
                          <button
                            type="button"
                            onClick={() => viewEmployeeRecord(employee.id)}
                            className="flex items-center gap-2 text-left text-primary hover:underline"
                            title="View employee record"
                          >
                            {employee.hasProfilePicture ? (
                              <EmployeeImage
                                employeeId={employee.id}
                                kind="profile-picture"
                                updatedAt={
                                  employee.profilePictureUpdatedAtUtc
                                }
                                alt={`${employee.firstName} ${employee.lastName} profile picture`}
                                className="size-6 shrink-0 rounded-full object-cover"
                                fallback={
                                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[10px] font-semibold text-muted-foreground">
                                    {getEmployeeInitials(employee)}
                                  </span>
                                }
                              />
                            ) : (
                              <BriefcaseBusiness
                                className="size-4 shrink-0"
                                aria-hidden="true"
                              />
                            )}
                            <span className="whitespace-nowrap">
                              {employee.employeeNumber} — {employee.lastName},{" "}
                              {employee.firstName}
                            </span>
                          </button>
                        ) : employeeLookupUnavailable ? (
                          <span className="text-sm text-muted-foreground">
                            Unavailable
                          </span>
                        ) : employeesQuery.isPending ? (
                          <span className="text-sm text-muted-foreground">
                            Loading...
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            —
                          </span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge isActive={user.isActive} />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        {employee ? (
                          <StatusBadge isActive={employee.isActive} />
                        ) : employeeLookupUnavailable ? (
                          <span className="text-sm text-muted-foreground">
                            Unavailable
                          </span>
                        ) : employeesQuery.isPending ? (
                          <span className="text-sm text-muted-foreground">
                            Loading...
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            —
                          </span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        {employee ? (
                          <AccountAccessBadge
                            userIsActive={user.isActive}
                            employeeIsActive={employee.isActive}
                          />
                        ) : employeeLookupUnavailable ? (
                          <span className="text-sm text-muted-foreground">
                            Unavailable
                          </span>
                        ) : employeesQuery.isPending ? (
                          <span
                            role="status"
                            className="text-sm text-muted-foreground"
                          >
                            Checking...
                          </span>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            Cannot be determined
                          </span>
                        )}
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

                          {canManageUsers && (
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
                          )}

                          {canManageUserRoles && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => openRolesDialog(user)}
                              aria-label={`Manage roles for ${user.userName}`}
                              title="Manage roles"
                              className="text-muted-foreground"
                            >
                              <ShieldCheck
                                className="size-4"
                                aria-hidden="true"
                              />
                            </Button>
                          )}

                          {canManageUsers && (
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
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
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

      {canManageUsers && editUserId && (
        <EditUserDialog
          userId={editUserId}
          onClose={() => setEditUserId(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      {detailsUserId && (
        <UserDetailsDialog
          userId={detailsUserId}
          onClose={closeDetailsDialog}
          onEdit={openEditDialog}
          onStatusChange={openStatusDialog}
          onViewEmployee={viewEmployeeRecord}
          canEdit={canManageUsers}
          canChangeStatus={canManageUsers}
        />
      )}

      {canManageUsers && statusUser && (
        <UserStatusDialog
          user={statusUser}
          linkedEmployee={
            employeesById.get(statusUser.employeeId) ?? null
          }
          onClose={() => setStatusUser(null)}
          onSuccess={handleStatusSuccess}
        />
      )}

      {canManageUserRoles && rolesUser && (
        <ManageUserRolesDialog
          user={rolesUser}
          onClose={() => setRolesUser(null)}
          onSaved={handleRolesSaved}
        />
      )}
    </section>
  );
}
