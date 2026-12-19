import { useEffect, useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  CheckCircle2,
  CircleAlert,
  Download,
  Eye,
  LoaderCircle,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  Upload,
  UserCheck,
  UserRound,
  Users,
  UserX,
} from "lucide-react";

import EditEmployeeDialog from "@/features/organization/employees/components/EditEmployeeDialog";
import EmployeeDetailsDialog from "@/features/organization/employees/components/EmployeeDetailsDialog";
import EmployeeForm from "@/features/organization/employees/components/EmployeeForm";
import EmployeeImage from "@/features/organization/employees/components/EmployeeImage";
import EmployeeImportDialog from "@/features/organization/employees/components/EmployeeImportDialog";
import EmployeeStatusDialog from "@/features/organization/employees/components/EmployeeStatusDialog";
import {
  exportEmployees,
  type EmployeeImportResult,
} from "@/features/organization/employees/api/employee-import-export-api";
import { saveBlobAsFile } from "@/features/organization/employees/utils/download-file";
import StatCard from "@/features/organization/shared/components/StatCard";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { EmployeeAccountBadge } from "@/features/organization/shared/components/AccountStatusBadge";
import { useDepartments } from "@/features/organization/departments/hooks/use-departments";
import { useEmployees } from "@/features/organization/employees/hooks/use-employees";
import { usePositions } from "@/features/organization/positions/hooks/use-positions";
import { useUsers } from "@/features/organization/users/hooks/use-users";
import type { Employee } from "@/features/organization/employees/types/employee";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { ORGANIZATION_PERMISSIONS } from "@/features/organization/shared/permissions";
import {
  getEmployeeInitials,
  getEmployeeListName,
} from "@/features/organization/employees/utils/employee-utils";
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

export default function EmployeesPage() {
  const { hasPermission } = usePermissions();
  const canManageEmployees = hasPermission(
    ORGANIZATION_PERMISSIONS.employeesManage,
  );
  const canExportEmployees = hasPermission(
    ORGANIZATION_PERMISSIONS.employeesRead,
  );

  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const linkedDetailsEmployeeId = searchParams.get("employeeId");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [editEmployeeId, setEditEmployeeId] = useState<string | null>(null);
  const [selectedDetailsEmployeeId, setSelectedDetailsEmployeeId] = useState<
    string | null
  >(null);
  const [statusEmployee, setStatusEmployee] = useState<Employee | null>(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [exportError, setExportError] = useState("");

  const detailsEmployeeId =
    selectedDetailsEmployeeId ?? linkedDetailsEmployeeId;

  const employeesQuery = useEmployees();
  const departmentsQuery = useDepartments();
  const positionsQuery = usePositions();
  const usersQuery = useUsers();

  const employees = useMemo(
    () => employeesQuery.data ?? [],
    [employeesQuery.data],
  );

  const usersByEmployeeId = useMemo(
    () =>
      new Map(
        (usersQuery.data ?? []).map((user) => [user.employeeId, user]),
      ),
    [usersQuery.data],
  );

  const departmentOptions = useMemo(() => {
    return [...(departmentsQuery.data ?? [])].sort((left, right) =>
      left.name.localeCompare(right.name),
    );
  }, [departmentsQuery.data]);

  const departmentNames = useMemo(
    () =>
      new Map(
        departmentOptions.map((department) => [
          department.id,
          department.name,
        ]),
      ),
    [departmentOptions],
  );

  const positionNames = useMemo(
    () =>
      new Map(
        (positionsQuery.data ?? []).map((position) => [
          position.id,
          position.name,
        ]),
      ),
    [positionsQuery.data],
  );

  const filteredEmployees = useMemo(() => {
    const query = search.trim().toLowerCase();

    return employees.filter((employee) => {
      if (statusFilter === "active" && !employee.isActive) {
        return false;
      }

      if (statusFilter === "inactive" && employee.isActive) {
        return false;
      }

      if (
        departmentFilter !== "all" &&
        employee.departmentId !== departmentFilter
      ) {
        return false;
      }

      if (!query) {
        return true;
      }

      const fullName = [
        employee.firstName,
        employee.middleName,
        employee.lastName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        employee.employeeNumber.toLowerCase().includes(query) ||
        employee.firstName.toLowerCase().includes(query) ||
        employee.lastName.toLowerCase().includes(query) ||
        Boolean(employee.middleName?.toLowerCase().includes(query)) ||
        fullName.includes(query)
      );
    });
  }, [employees, search, statusFilter, departmentFilter]);

  const activeCount = useMemo(
    () => employees.filter((employee) => employee.isActive).length,
    [employees],
  );
  const inactiveCount = employees.length - activeCount;
  const hasFilters =
    search.trim() !== "" ||
    statusFilter !== "all" ||
    departmentFilter !== "all";

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  const isRefreshing =
    employeesQuery.isFetching ||
    departmentsQuery.isFetching ||
    positionsQuery.isFetching ||
    usersQuery.isFetching;

  function openCreateDialog() {
    setIsCreateOpen(true);
  }

  function handleRefresh() {
    void employeesQuery.refetch();
    void departmentsQuery.refetch();
    void positionsQuery.refetch();
    void usersQuery.refetch();
  }

  function clearLinkedDetailsParam() {
    if (!searchParams.has("employeeId")) return;

    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("employeeId");
    setSearchParams(nextParams, { replace: true });
  }

  function openDetailsDialog(employeeId: string) {
    setSelectedDetailsEmployeeId(employeeId);
  }

  function closeDetailsDialog() {
    setSelectedDetailsEmployeeId(null);
    clearLinkedDetailsParam();
  }

  function openEditDialog(employeeId: string) {
    closeDetailsDialog();
    setEditEmployeeId(employeeId);
  }

  function openStatusDialog(employee: Employee) {
    closeDetailsDialog();
    setStatusEmployee(employee);
  }

  function viewUserAccount(userId: string) {
    navigate(`/organization/users?userId=${encodeURIComponent(userId)}`);
  }

  const exportMutation = useMutation({
    mutationFn: exportEmployees,
    onSuccess: ({ blob, fileName }) => {
      setExportError("");
      saveBlobAsFile(
        blob,
        fileName ??
          `employees-${new Date().toISOString().slice(0, 10)}.xlsx`,
      );
    },
    onError: (error) => {
      setExportError(
        error instanceof ApiError
          ? error.message
          : "Unable to export employees. Please try again.",
      );
    },
  });

  const exportFilters = {
    search: search.trim() || undefined,
    status: statusFilter === "all" ? undefined : statusFilter,
    departmentId:
      departmentFilter === "all" ? undefined : departmentFilter,
  };

  function handleExport() {
    setExportError("");
    exportMutation.mutate(exportFilters);
  }

  function handleCreateSuccess() {
    setIsCreateOpen(false);
    setSuccessMessage("Employee created successfully.");
  }

  function handleImportSuccess(result: EmployeeImportResult) {
    setIsImportOpen(false);
    setExportError("");
    setSuccessMessage(
      `Import complete: ${result.created} created, ${result.updated} updated, ${result.unchanged} unchanged.`,
    );
  }

  function handleEditSuccess() {
    setEditEmployeeId(null);
    setSuccessMessage("Employee updated successfully.");
  }

  function handleStatusSuccess(isActive: boolean) {
    const linkedUser = statusEmployee
      ? usersByEmployeeId.get(statusEmployee.id)
      : null;

    setStatusEmployee(null);
    setSuccessMessage(
      isActive
        ? linkedUser && !linkedUser.isActive
          ? "Employee activated. The linked user account remains inactive, so sign-in is still blocked."
          : "Employee activated successfully."
        : linkedUser
          ? linkedUser.isActive
            ? "Employee deactivated. The linked user account can no longer sign in."
            : "Employee deactivated. The linked user account was already inactive."
          : "Employee deactivated successfully.",
    );
  }

  const lookupError = departmentsQuery.isError || positionsQuery.isError;

  const accountsUnavailable = usersQuery.isError && !usersQuery.data;

  const accountInfoPermissionDenied =
    accountsUnavailable &&
    usersQuery.error instanceof ApiError &&
    usersQuery.error.status === 403;

  const accountInfoError =
    accountsUnavailable && !accountInfoPermissionDenied
      ? usersQuery.error instanceof ApiError
        ? usersQuery.error.message
        : "User account information could not be loaded."
      : "";

  const accountInfoNotice = accountInfoPermissionDenied
    ? "Linked user account information is hidden because your role does not include user account management."
    : accountInfoError;

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">ORGANIZATION</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Employees</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage employee records, department assignments, and record
            status.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canManageEmployees && (
            <Button onClick={openCreateDialog} className="h-10 px-4">
              <Plus className="size-4" aria-hidden="true" />
              Add employee
            </Button>
          )}

          {canManageEmployees && (
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsImportOpen(true)}
              className="h-10 px-4"
            >
              <Upload className="size-4" aria-hidden="true" />
              Import
            </Button>
          )}

          {canExportEmployees && (
            <Button
              type="button"
              variant="outline"
              onClick={handleExport}
              disabled={exportMutation.isPending}
              className="h-10 px-4"
            >
              <Download className="size-4" aria-hidden="true" />
              {exportMutation.isPending ? "Exporting..." : "Export Excel"}
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={handleRefresh}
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
          label="Total employees"
          value={employeesQuery.isSuccess ? employees.length : "—"}
          icon={Users}
        />
        <StatCard
          label="Active"
          value={employeesQuery.isSuccess ? activeCount : "—"}
          icon={UserCheck}
          valueClassName="text-emerald-700 dark:text-emerald-400"
        />
        <StatCard
          label="Inactive"
          value={employeesQuery.isSuccess ? inactiveCount : "—"}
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

      {exportError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <CircleAlert
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{exportError}</span>
        </div>
      )}

      {accountInfoPermissionDenied && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground"
        >
          <CircleAlert
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>
            Linked user account information is hidden because your role does
            not include user account management. Employee records can still be
            viewed and managed.
          </span>
        </div>
      )}

      {accountInfoError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between dark:text-amber-300"
        >
          <div className="flex items-start gap-2">
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{accountInfoError}</span>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => void usersQuery.refetch()}
            className="h-9 shrink-0 px-3"
          >
            Retry
          </Button>
        </div>
      )}

      {lookupError && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 sm:flex-row sm:items-center sm:justify-between dark:text-amber-300"
        >
          <div className="flex items-start gap-2">
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>
              Some department or position names could not be loaded. Employee
              records are still available.
            </span>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (departmentsQuery.isError) {
                void departmentsQuery.refetch();
              }

              if (positionsQuery.isError) {
                void positionsQuery.refetch();
              }
            }}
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
              <h2 className="font-semibold">Employee directory</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {employeesQuery.isPending
                  ? "Loading employees..."
                  : `${filteredEmployees.length} of ${employees.length} employees`}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative">
                <label htmlFor="employee-search" className="sr-only">
                  Search employees by number or name
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="employee-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search number or name..."
                  className="h-10 pl-9 sm:w-64"
                />
              </div>

              <div>
                <label htmlFor="employee-status-filter" className="sr-only">
                  Filter employees by status
                </label>
                <select
                  id="employee-status-filter"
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

              <div>
                <label
                  htmlFor="employee-department-filter"
                  className="sr-only"
                >
                  Filter employees by department
                </label>
                <select
                  id="employee-department-filter"
                  value={departmentFilter}
                  onChange={(event) =>
                    setDepartmentFilter(event.target.value)
                  }
                  disabled={
                    departmentsQuery.isPending || departmentsQuery.isError
                  }
                  className={filterSelectClassName}
                >
                  <option value="all">All departments</option>
                  {departmentOptions.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                      {!department.isActive ? " (Inactive)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>

        {employeesQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading employees...
          </div>
        ) : employeesQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load employees</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {employeesQuery.error instanceof Error
                ? employeesQuery.error.message
                : "An unexpected error occurred."}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void employeesQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Users className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters ? "No matching employees" : "No employees yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try adjusting your search or filters."
                : "Add your first employee to start building the organization directory."}
            </p>
            {hasFilters ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                  setDepartmentFilter("all");
                }}
                className="mt-4 h-10 px-4"
              >
                Clear filters
              </Button>
            ) : canManageEmployees ? (
              <Button onClick={openCreateDialog} className="mt-4 h-10 px-4">
                <Plus className="size-4" aria-hidden="true" />
                Add employee
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Employee number
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Employee name
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Department
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Position
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Work email
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Contact number
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Employment status
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    User account
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filteredEmployees.map((employee) => {
                  const departmentName = departmentNames.get(
                    employee.departmentId,
                  );
                  const positionName = employee.positionId
                    ? positionNames.get(employee.positionId)
                    : undefined;
                  const displayName = getEmployeeListName(employee);
                  const linkedUser = usersByEmployeeId.get(employee.id);

                  return (
                    <tr key={employee.id} className="hover:bg-muted/30">
                      <td className="whitespace-nowrap px-4 py-3 font-medium">
                        {employee.employeeNumber}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {employee.hasProfilePicture ? (
                            <EmployeeImage
                              employeeId={employee.id}
                              kind="profile-picture"
                              updatedAt={employee.profilePictureUpdatedAtUtc}
                              alt={`${displayName} profile picture`}
                              className="size-9 shrink-0 rounded-full object-cover"
                              fallback={
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                                  {getEmployeeInitials(employee)}
                                </span>
                              }
                            />
                          ) : (
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                              {getEmployeeInitials(employee)}
                            </span>
                          )}
                          <span className="whitespace-nowrap font-medium">
                            {displayName}
                          </span>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        {departmentName ?? "—"}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        {positionName ?? "—"}
                      </td>

                      <td className="px-4 py-3">
                        {employee.workEmail ? (
                          <a
                            href={`mailto:${employee.workEmail}`}
                            className="text-primary hover:underline"
                          >
                            {employee.workEmail}
                          </a>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        {employee.contactNumber ? (
                          <a
                            href={`tel:${employee.contactNumber}`}
                            className="text-primary hover:underline"
                          >
                            {employee.contactNumber}
                          </a>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge isActive={employee.isActive} />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <EmployeeAccountBadge
                            user={linkedUser}
                            isLoading={usersQuery.isPending}
                            isUnavailable={accountsUnavailable}
                          />
                          {linkedUser && !accountsUnavailable && (
                            <button
                              type="button"
                              onClick={() => viewUserAccount(linkedUser.id)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                            >
                              <UserRound
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              View
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openDetailsDialog(employee.id)}
                            aria-label={`View details for ${displayName}`}
                            title="View details"
                            className="text-muted-foreground"
                          >
                            <Eye className="size-4" aria-hidden="true" />
                          </Button>

                          {canManageEmployees && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditDialog(employee.id)}
                              aria-label={`Edit ${displayName}`}
                              title="Edit employee"
                              className="text-muted-foreground"
                            >
                              <Pencil className="size-4" aria-hidden="true" />
                            </Button>
                          )}

                          {canManageEmployees && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => openStatusDialog(employee)}
                              aria-label={
                                employee.isActive
                                  ? `Deactivate ${displayName}`
                                  : `Activate ${displayName}`
                              }
                              title={
                                employee.isActive
                                  ? "Deactivate employee"
                                  : "Activate employee"
                              }
                              className={
                                employee.isActive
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
              <DialogTitle>Add employee</DialogTitle>
              <DialogDescription>
                Create a new employee record. Fields marked * are required.
              </DialogDescription>
            </DialogHeader>

            <EmployeeForm
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={handleCreateSuccess}
            />
          </DialogContent>
        </Dialog>
      )}

      {canManageEmployees && isImportOpen && (
        <EmployeeImportDialog
          exportFilters={exportFilters}
          onClose={() => setIsImportOpen(false)}
          onSuccess={handleImportSuccess}
        />
      )}

      {canManageEmployees && editEmployeeId && (
        <EditEmployeeDialog
          employeeId={editEmployeeId}
          onClose={() => setEditEmployeeId(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      {detailsEmployeeId && (
        <EmployeeDetailsDialog
          employeeId={detailsEmployeeId}
          linkedUser={usersByEmployeeId.get(detailsEmployeeId) ?? null}
          accountsLoading={usersQuery.isPending}
          accountInfoError={accountInfoNotice}
          onClose={closeDetailsDialog}
          onEdit={openEditDialog}
          onStatusChange={openStatusDialog}
          onViewUserAccount={viewUserAccount}
          canEdit={canManageEmployees}
          canChangeStatus={canManageEmployees}
        />
      )}

      {canManageEmployees && statusEmployee && (
        <EmployeeStatusDialog
          employee={statusEmployee}
          linkedUser={usersByEmployeeId.get(statusEmployee.id) ?? null}
          accountInfoUnavailable={accountsUnavailable}
          onClose={() => setStatusEmployee(null)}
          onSuccess={handleStatusSuccess}
        />
      )}
    </section>
  );
}
