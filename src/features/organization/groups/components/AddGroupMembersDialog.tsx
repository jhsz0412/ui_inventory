import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, LoaderCircle, Search, Users } from "lucide-react";

import {
  addGroupMembers,
  type AddGroupMembersRequest,
} from "@/features/organization/groups/api/group-member-api";
import { groupMembersQueryKey } from "@/features/organization/groups/hooks/use-group-members";
import { useDepartments } from "@/features/organization/departments/hooks/use-departments";
import { useEmployees } from "@/features/organization/employees/hooks/use-employees";
import { getEmployeeListName } from "@/features/organization/employees/utils/employee-utils";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type SelectionMode = "employees" | "department" | "all";

type AddGroupMembersDialogProps = {
  groupId: string;
  memberIds: Set<string>;
  onClose: () => void;
  onSuccess: (eligibleEmployees: number) => void;
};

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50";

function getErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This group or one of the selected records could not be found. The list may be out of date.";
    }

    return error.message;
  }

  return "Unable to add members to the group. Please try again.";
}

export default function AddGroupMembersDialog({
  groupId,
  memberIds,
  onClose,
  onSuccess,
}: AddGroupMembersDialogProps) {
  const queryClient = useQueryClient();
  const employeesQuery = useEmployees();
  const departmentsQuery = useDepartments();

  const [mode, setMode] = useState<SelectionMode>("employees");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [departmentId, setDepartmentId] = useState("");

  const activeEmployees = useMemo(() => {
    return (employeesQuery.data ?? [])
      .filter((employee) => employee.isActive)
      .sort((left, right) =>
        left.employeeNumber.localeCompare(right.employeeNumber),
      );
  }, [employeesQuery.data]);

  const departmentNames = useMemo(
    () =>
      new Map(
        (departmentsQuery.data ?? []).map((department) => [
          department.id,
          department.name,
        ]),
      ),
    [departmentsQuery.data],
  );

  const departmentOptions = useMemo(() => {
    return (departmentsQuery.data ?? [])
      .filter((department) => department.isActive)
      .sort((left, right) => left.name.localeCompare(right.name));
  }, [departmentsQuery.data]);

  const filteredEmployees = useMemo(() => {
    const query = employeeSearch.trim().toLowerCase();

    if (!query) return activeEmployees;

    return activeEmployees.filter((employee) => {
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
        fullName.includes(query)
      );
    });
  }, [activeEmployees, employeeSearch]);

  const selectableFilteredEmployees = useMemo(
    () =>
      filteredEmployees.filter((employee) => !memberIds.has(employee.id)),
    [filteredEmployees, memberIds],
  );

  const departmentEmployeeCount = useMemo(() => {
    if (!departmentId) return 0;

    return activeEmployees.filter(
      (employee) => employee.departmentId === departmentId,
    ).length;
  }, [activeEmployees, departmentId]);

  const addMutation = useMutation({
    mutationFn: () => {
      let request: AddGroupMembersRequest;

      if (mode === "employees") {
        request = {
          employeeIds: Array.from(selectedIds),
          departmentId: null,
          includeAllEmployees: false,
        };
      } else if (mode === "department") {
        request = {
          employeeIds: null,
          departmentId,
          includeAllEmployees: false,
        };
      } else {
        request = {
          employeeIds: null,
          departmentId: null,
          includeAllEmployees: true,
        };
      }

      return addGroupMembers(groupId, request);
    },
    onSuccess: async (response) => {
      await queryClient.invalidateQueries({
        queryKey: groupMembersQueryKey(groupId),
      });

      onSuccess(response.eligibleEmployees);
    },
  });

  function toggleEmployee(employeeId: string) {
    setSelectedIds((previous) => {
      const next = new Set(previous);

      if (next.has(employeeId)) {
        next.delete(employeeId);
      } else {
        next.add(employeeId);
      }

      return next;
    });
  }

  function selectAllVisible() {
    setSelectedIds((previous) => {
      const next = new Set(previous);

      for (const employee of selectableFilteredEmployees) {
        next.add(employee.id);
      }

      return next;
    });
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  const employeesUnavailable =
    employeesQuery.isPending || employeesQuery.isError;
  const departmentsUnavailable =
    departmentsQuery.isPending || departmentsQuery.isError;

  const canSubmit =
    !addMutation.isPending &&
    (mode === "employees"
      ? selectedIds.size > 0 && !employeesUnavailable
      : mode === "department"
        ? Boolean(departmentId) && !departmentsUnavailable
        : activeEmployees.length > 0 && !employeesUnavailable);

  const submitLabel =
    mode === "employees" ? "Add selected members" : "Add members";

  return (
    <Dialog
      open
      disablePointerDismissal={addMutation.isPending}
      onOpenChange={(open) => {
        if (!open && !addMutation.isPending) {
          onClose();
        }
      }}
    >
      <DialogContent
        className="max-w-2xl"
        showCloseButton={!addMutation.isPending}
      >
        <DialogHeader>
          <DialogTitle>Add members</DialogTitle>
          <DialogDescription>
            Choose exactly one selection method: individual employees, a
            department, or all active employees.
          </DialogDescription>
        </DialogHeader>

        <fieldset className="space-y-2">
          <legend className="sr-only">Selection method</legend>

          <label
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
              mode === "employees"
                ? "border-primary bg-primary/5"
                : "border-border hover:bg-muted/40",
            )}
          >
            <input
              type="radio"
              name="member-selection-method"
              value="employees"
              checked={mode === "employees"}
              onChange={() => setMode("employees")}
              className="mt-1 size-4"
            />
            <span>
              <span className="block text-sm font-medium">
                Select individual employees
              </span>
              <span className="block text-xs text-muted-foreground">
                Choose one or more active employees.
              </span>
            </span>
          </label>

          <label
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
              mode === "department"
                ? "border-primary bg-primary/5"
                : "border-border hover:bg-muted/40",
            )}
          >
            <input
              type="radio"
              name="member-selection-method"
              value="department"
              checked={mode === "department"}
              onChange={() => setMode("department")}
              className="mt-1 size-4"
            />
            <span>
              <span className="block text-sm font-medium">
                Select employees by department
              </span>
              <span className="block text-xs text-muted-foreground">
                Add all active employees in one department.
              </span>
            </span>
          </label>

          <label
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
              mode === "all"
                ? "border-primary bg-primary/5"
                : "border-border hover:bg-muted/40",
            )}
          >
            <input
              type="radio"
              name="member-selection-method"
              value="all"
              checked={mode === "all"}
              onChange={() => setMode("all")}
              className="mt-1 size-4"
            />
            <span>
              <span className="block text-sm font-medium">
                Include all employees
              </span>
              <span className="block text-xs text-muted-foreground">
                Add every active employee to this group.
              </span>
            </span>
          </label>
        </fieldset>

        {mode === "employees" && (
          <div className="space-y-3">
            {employeesQuery.isPending ? (
              <div
                role="status"
                className="flex items-center justify-center gap-2 rounded-lg border border-border p-6 text-sm text-muted-foreground"
              >
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
                Loading employees...
              </div>
            ) : employeesQuery.isError ? (
              <div className="space-y-3 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <p>
                  {employeesQuery.error instanceof Error
                    ? employeesQuery.error.message
                    : "Unable to load employees."}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void employeesQuery.refetch()}
                  className="h-9 px-3"
                >
                  Try again
                </Button>
              </div>
            ) : activeEmployees.length === 0 ? (
              <p
                role="alert"
                className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300"
              >
                There are no active employees available to add.
              </p>
            ) : (
              <>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div className="relative flex-1">
                    <label htmlFor="member-employee-search" className="sr-only">
                      Search active employees
                    </label>
                    <Search
                      className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      id="member-employee-search"
                      type="search"
                      value={employeeSearch}
                      onChange={(event) => setEmployeeSearch(event.target.value)}
                      placeholder="Search number or name..."
                      className="h-10 pl-9"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={selectAllVisible}
                      disabled={selectableFilteredEmployees.length === 0}
                      className="h-9 px-3"
                    >
                      Select all visible
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={clearSelection}
                      disabled={selectedIds.size === 0}
                      className="h-9 px-3"
                    >
                      Clear
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    {selectedIds.size} employee
                    {selectedIds.size === 1 ? "" : "s"} selected
                  </span>
                  <span>
                    {activeEmployees.length} active employee
                    {activeEmployees.length === 1 ? "" : "s"} available
                  </span>
                </div>

                <div className="max-h-64 space-y-1 overflow-y-auto rounded-lg border border-border p-2">
                  {filteredEmployees.length === 0 ? (
                    <p className="p-4 text-center text-sm text-muted-foreground">
                      No employees match your search.
                    </p>
                  ) : (
                    filteredEmployees.map((employee) => {
                      const isMember = memberIds.has(employee.id);
                      const isSelected = selectedIds.has(employee.id);
                      const departmentName = departmentNames.get(
                        employee.departmentId,
                      );

                      return (
                        <label
                          key={employee.id}
                          className={cn(
                            "flex items-start gap-3 rounded-md p-2",
                            isMember
                              ? "cursor-not-allowed opacity-60"
                              : "cursor-pointer hover:bg-muted/50",
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            disabled={isMember}
                            onChange={() => toggleEmployee(employee.id)}
                            className="mt-1 size-4 shrink-0 rounded border-input"
                          />

                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-medium">
                              {getEmployeeListName(employee)}
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              {employee.employeeNumber}
                              {departmentName ? ` · ${departmentName}` : ""}
                            </span>
                          </span>

                          {isMember && (
                            <span className="shrink-0 text-xs text-muted-foreground">
                              Already a member
                            </span>
                          )}
                        </label>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {mode === "department" && (
          <div className="space-y-3">
            {departmentsQuery.isPending ? (
              <p
                role="status"
                className="flex items-center justify-center gap-2 rounded-lg border border-border p-6 text-sm text-muted-foreground"
              >
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
                Loading departments...
              </p>
            ) : departmentsQuery.isError ? (
              <div className="space-y-3 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
                <p>
                  {departmentsQuery.error instanceof Error
                    ? departmentsQuery.error.message
                    : "Unable to load departments."}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void departmentsQuery.refetch()}
                  className="h-9 px-3"
                >
                  Try again
                </Button>
              </div>
            ) : departmentOptions.length === 0 ? (
              <p
                role="alert"
                className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300"
              >
                There are no active departments available.
              </p>
            ) : (
              <>
                <div className="space-y-2">
                  <label
                    htmlFor="member-department"
                    className="text-sm font-medium"
                  >
                    Department
                  </label>
                  <select
                    id="member-department"
                    value={departmentId}
                    onChange={(event) => setDepartmentId(event.target.value)}
                    className={selectClassName}
                    aria-required="true"
                  >
                    <option value="">Select a department</option>
                    {departmentOptions.map((department) => (
                      <option key={department.id} value={department.id}>
                        {department.code} — {department.name}
                      </option>
                    ))}
                  </select>
                </div>

                <p className="text-xs text-muted-foreground">
                  {departmentId
                    ? `${departmentEmployeeCount} active employee${
                        departmentEmployeeCount === 1 ? "" : "s"
                      } currently belong to this department.`
                    : "All active employees in the selected department will be added."}
                </p>
              </>
            )}
          </div>
        )}

        {mode === "all" && (
          <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
            {employeesQuery.isPending ? (
              <p className="text-muted-foreground">
                Loading employee count...
              </p>
            ) : employeesQuery.isError ? (
              <div className="space-y-3">
                <p className="text-destructive">
                  {employeesQuery.error instanceof Error
                    ? employeesQuery.error.message
                    : "Unable to load employees."}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void employeesQuery.refetch()}
                  className="h-9 px-3"
                >
                  Try again
                </Button>
              </div>
            ) : (
              <>
                <p className="font-medium">
                  {activeEmployees.length} active employee
                  {activeEmployees.length === 1 ? "" : "s"} will be added.
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Employees who are already members of this group are ignored.
                </p>
              </>
            )}
          </div>
        )}

        {addMutation.isError && (
          <div
            role="alert"
            className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <CircleAlert
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{getErrorMessage(addMutation.error)}</span>
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={addMutation.isPending}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={() => addMutation.mutate()}
            disabled={!canSubmit}
            className="h-10 px-4"
          >
            {addMutation.isPending ? (
              <>
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
                Adding...
              </>
            ) : (
              <>
                <Users className="size-4" aria-hidden="true" />
                {submitLabel}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
