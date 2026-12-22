import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  CheckCircle2,
  CircleOff,
  Eye,
  LoaderCircle,
  Pencil,
  Plus,
  Power,
  Search,
  Star,
  StarOff,
} from "lucide-react";

import DepartmentDetailsDialog from "@/features/organization/departments/components/DepartmentDetailsDialog";
import DepartmentForm from "@/features/organization/departments/components/DepartmentForm";
import DepartmentStatusDialog from "@/features/organization/departments/components/DepartmentStatusDialog";
import EditDepartmentDialog from "@/features/organization/departments/components/EditDepartmentDialog";
import ProcessingDepartmentDialog from "@/features/organization/departments/components/ProcessingDepartmentDialog";
import { departmentsQueryKey, useDepartments } from "@/features/organization/departments/hooks/use-departments";
import DirectorySpreadsheetActions from "@/features/organization/shared/components/DirectorySpreadsheetActions";
import type { Department } from "@/features/organization/departments/types/department";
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

type StatusFilter = "all" | "active" | "inactive";

const filterSelectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto";

export default function DepartmentsPage() {
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission(
    ORGANIZATION_PERMISSIONS.departmentsCreate,
  );
  const canUpdate = hasPermission(
    ORGANIZATION_PERMISSIONS.departmentsUpdate,
  );
  const canManageProcessing = hasPermission(
    ORGANIZATION_PERMISSIONS.departmentsProcessingManage,
  );

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editDepartmentId, setEditDepartmentId] = useState<string | null>(null);
  const [detailsDepartmentId, setDetailsDepartmentId] = useState<string | null>(
    null,
  );
  const [statusDepartment, setStatusDepartment] = useState<Department | null>(
    null,
  );
  const [processingTarget, setProcessingTarget] = useState<Department | null>(
    null,
  );
  const [successMessage, setSuccessMessage] = useState("");

  const departmentsQuery = useDepartments();

  const departments = useMemo(
    () => departmentsQuery.data ?? [],
    [departmentsQuery.data],
  );

  const filteredDepartments = useMemo(() => {
    const query = search.trim().toLowerCase();

    return departments.filter((department) => {
      if (statusFilter === "active" && !department.isActive) {
        return false;
      }

      if (statusFilter === "inactive" && department.isActive) {
        return false;
      }

      if (!query) {
        return true;
      }

      return (
        department.code.toLowerCase().includes(query) ||
        department.name.toLowerCase().includes(query)
      );
    });
  }, [departments, search, statusFilter]);

  const activeCount = useMemo(
    () => departments.filter((department) => department.isActive).length,
    [departments],
  );
  const processingDepartment = useMemo(
    () => departments.find((department) => department.isProcessingDepartment),
    [departments],
  );
  const inactiveCount = departments.length - activeCount;
  const hasFilters = search.trim() !== "" || statusFilter !== "all";

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  const isRefreshing = departmentsQuery.isFetching;

  function openCreateDialog() {
    setIsCreateOpen(true);
  }

  function openDetailsDialog(departmentId: string) {
    setDetailsDepartmentId(departmentId);
  }

  function openEditDialog(departmentId: string) {
    setDetailsDepartmentId(null);
    setEditDepartmentId(departmentId);
  }

  function openStatusDialog(department: Department) {
    setDetailsDepartmentId(null);
    setStatusDepartment(department);
  }

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
  }

  function handleCreateSuccess() {
    setIsCreateOpen(false);
    setSuccessMessage("Department created successfully.");
  }

  function handleEditSuccess() {
    setEditDepartmentId(null);
    setSuccessMessage("Department updated successfully.");
  }

  function handleStatusSuccess(isActive: boolean) {
    setStatusDepartment(null);
    setSuccessMessage(
      isActive
        ? "Department activated successfully."
        : "Department deactivated successfully.",
    );
  }

  function handleProcessingSuccess(isProcessingDepartment: boolean) {
    setProcessingTarget(null);
    setSuccessMessage(
      isProcessingDepartment
        ? "Processing department updated successfully."
        : "Processing department designation removed successfully.",
    );
  }

  const loadErrorMessage = departmentsQuery.isError
    ? departmentsQuery.error instanceof ApiError
      ? departmentsQuery.error.status === 403
        ? "You do not have permission to view departments."
        : departmentsQuery.error.message
      : "An unexpected error occurred."
    : "";

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">ORGANIZATION</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Departments</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage department records and availability for employee
            assignments.
          </p>
          {departmentsQuery.isSuccess && (
            <p className="mt-2 text-sm text-muted-foreground">
              Processing department:{" "}
              <span className="font-medium text-foreground">
                {processingDepartment
                  ? processingDepartment.name
                  : "None designated yet"}
              </span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <DirectorySpreadsheetActions
            resource="departments"
            queryKey={departmentsQueryKey}
            filters={{ search, status: statusFilter }}
            canExport={hasPermission(ORGANIZATION_PERMISSIONS.departmentsRead)}
            canImport={hasPermission(ORGANIZATION_PERMISSIONS.departmentsRead) && canCreate && canUpdate}
            onAdd={canCreate ? openCreateDialog : undefined}
            onRefresh={() => void departmentsQuery.refetch()}
            isRefreshing={isRefreshing}
            onSuccess={setSuccessMessage}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Total departments"
          value={departmentsQuery.isSuccess ? departments.length : "—"}
          icon={Building2}
        />
        <StatCard
          label="Active"
          value={departmentsQuery.isSuccess ? activeCount : "—"}
          icon={CheckCircle2}
          valueClassName="text-emerald-700 dark:text-emerald-400"
        />
        <StatCard
          label="Inactive"
          value={departmentsQuery.isSuccess ? inactiveCount : "—"}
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
              <h2 className="font-semibold">Department directory</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {departmentsQuery.isPending
                  ? "Loading departments..."
                  : `${filteredDepartments.length} of ${departments.length} departments`}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative">
                <label htmlFor="department-search" className="sr-only">
                  Search departments by code or name
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="department-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search code or name..."
                  className="h-10 pl-9 sm:w-64"
                />
              </div>

              <div>
                <label htmlFor="department-status-filter" className="sr-only">
                  Filter departments by status
                </label>
                <select
                  id="department-status-filter"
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

        {departmentsQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading departments...
          </div>
        ) : departmentsQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load departments</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void departmentsQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : filteredDepartments.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Building2 className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters ? "No matching departments" : "No departments yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try adjusting your search or filters."
                : "Add your first department to start organizing employee assignments."}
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
            ) : canCreate ? (
              <Button onClick={openCreateDialog} className="mt-4 h-10 px-4">
                <Plus className="size-4" aria-hidden="true" />
                Add department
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
                    Department code
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Department name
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
                {filteredDepartments.map((department) => (
                  <tr key={department.id} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {department.code}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span>{department.name}</span>
                        {department.isProcessingDepartment && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                            <Star className="size-3" aria-hidden="true" />
                            Processing department
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <StatusBadge isActive={department.isActive} />
                    </td>

                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDateTime(department.createdAtUtc)}
                    </td>

                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => openDetailsDialog(department.id)}
                          aria-label={`View details for ${department.name}`}
                          title="View details"
                          className="text-muted-foreground"
                        >
                          <Eye className="size-4" aria-hidden="true" />
                        </Button>

                        {canUpdate && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditDialog(department.id)}
                            aria-label={`Edit ${department.name}`}
                            title="Edit department"
                            className="text-muted-foreground"
                          >
                            <Pencil className="size-4" aria-hidden="true" />
                          </Button>
                        )}

                        {canManageProcessing &&
                          (department.isProcessingDepartment ||
                            department.isActive) && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => setProcessingTarget(department)}
                              aria-label={
                                department.isProcessingDepartment
                                  ? `Remove processing designation from ${department.name}`
                                  : `Set ${department.name} as processing department`
                              }
                              title={
                                department.isProcessingDepartment
                                  ? "Remove processing designation"
                                  : "Set as processing department"
                              }
                              className={
                                department.isProcessingDepartment
                                  ? "text-primary hover:bg-primary/10"
                                  : "text-muted-foreground"
                              }
                            >
                              {department.isProcessingDepartment ? (
                                <StarOff
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Star
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              )}
                            </Button>
                          )}

                        {canUpdate && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openStatusDialog(department)}
                            aria-label={
                              department.isActive
                                ? `Deactivate ${department.name}`
                                : `Activate ${department.name}`
                            }
                            title={
                              department.isActive
                                ? "Deactivate department"
                                : "Activate department"
                            }
                            className={
                              department.isActive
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
              <DialogTitle>Add department</DialogTitle>
              <DialogDescription>
                Create a new department record. Fields marked * are required.
              </DialogDescription>
            </DialogHeader>

            <DepartmentForm
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={handleCreateSuccess}
            />
          </DialogContent>
        </Dialog>
      )}

      {canUpdate && editDepartmentId && (
        <EditDepartmentDialog
          departmentId={editDepartmentId}
          onClose={() => setEditDepartmentId(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      {detailsDepartmentId && (
        <DepartmentDetailsDialog
          departmentId={detailsDepartmentId}
          onClose={() => setDetailsDepartmentId(null)}
          onEdit={openEditDialog}
          onStatusChange={openStatusDialog}
          canEdit={canUpdate}
          canChangeStatus={canUpdate}
        />
      )}

      {canUpdate && statusDepartment && (
        <DepartmentStatusDialog
          department={statusDepartment}
          onClose={() => setStatusDepartment(null)}
          onSuccess={handleStatusSuccess}
        />
      )}

      {canManageProcessing && processingTarget && (
        <ProcessingDepartmentDialog
          department={processingTarget}
          onClose={() => setProcessingTarget(null)}
          onSuccess={handleProcessingSuccess}
        />
      )}
    </section>
  );
}
