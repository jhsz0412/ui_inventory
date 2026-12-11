import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Inbox,
  LoaderCircle,
  Lock,
  RefreshCw,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";

import ApprovalStatusBadge from "@/features/approvals/components/ApprovalStatusBadge";
import { useApprovalInbox } from "@/features/approvals/hooks/use-approvals";
import { APPROVAL_PERMISSIONS } from "@/features/approvals/permissions";
import {
  getApprovalsErrorMessage,
  getEmployeeReference,
  toRequisitionStatus,
} from "@/features/approvals/utils/approval-utils";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { useDepartments } from "@/features/organization/departments/hooks/use-departments";
import { useEmployees } from "@/features/organization/employees/hooks/use-employees";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import RequisitionStatusBadge from "@/features/requisitions/components/RequisitionStatusBadge";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto";

export default function ApprovalInboxPage() {
  const { hasPermission } = usePermissions();
  const canRead = hasPermission(APPROVAL_PERMISSIONS.inboxRead);
  const [searchParams, setSearchParams] = useSearchParams();

  const pageParam = Number(searchParams.get("page") ?? "1");
  const page =
    Number.isFinite(pageParam) && pageParam >= 1 ? Math.floor(pageParam) : 1;
  const departmentId = searchParams.get("departmentId") ?? "";

  const inboxQuery = useApprovalInbox(
    {
      page,
      pageSize: PAGE_SIZE,
      departmentId: departmentId || undefined,
    },
    canRead,
  );
  const departmentsQuery = useDepartments();
  const employeesQuery = useEmployees();

  const departments = [...(departmentsQuery.data ?? [])].sort((left, right) =>
    left.name.localeCompare(right.name),
  );
  const items = inboxQuery.data?.items ?? [];
  const totalCount = inboxQuery.data?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const hasDepartmentFilter = departmentId !== "";

  function updateDepartmentFilter(value: string) {
    const nextParams = new URLSearchParams(searchParams);

    if (value) {
      nextParams.set("departmentId", value);
    } else {
      nextParams.delete("departmentId");
    }

    nextParams.delete("page");
    setSearchParams(nextParams, { replace: true });
  }

  function goToPage(nextPage: number) {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("page", String(nextPage));
    setSearchParams(nextParams, { replace: true });
  }

  if (!canRead) {
    return (
      <section className="space-y-6">
        <div>
          <p className="text-sm font-medium text-primary">APPROVALS</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            My Approval Inbox
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Requisitions currently waiting for your decision.
          </p>
        </div>

        <div className="flex flex-col items-center rounded-xl border border-border bg-card p-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-medium">
            You do not have permission to view the approval inbox
          </p>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            Ask an administrator to grant the approvals.inbox.read permission to
            access this page.
          </p>
        </div>
      </section>
    );
  }

  const loadErrorMessage = inboxQuery.isError
    ? getApprovalsErrorMessage(
        inboxQuery.error,
        "Unable to load your approval inbox.",
      )
    : "";

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">APPROVALS</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            My Approval Inbox
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Requisitions currently waiting for your decision. The inbox is
            limited to your authenticated employee record.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => void inboxQuery.refetch()}
            disabled={inboxQuery.isFetching}
            className="h-10 px-4"
          >
            <RefreshCw
              className={cn(
                "size-4",
                inboxQuery.isFetching && "animate-spin",
              )}
              aria-hidden="true"
            />
            {inboxQuery.isFetching ? "Refreshing..." : "Refresh"}
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card">
        <div className="border-b border-border p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-semibold">Pending approvals</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {inboxQuery.isPending
                  ? "Loading pending approvals..."
                  : `${totalCount} pending approval${
                      totalCount === 1 ? "" : "s"
                    }`}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div>
                <label
                  htmlFor="inbox-department-filter"
                  className="sr-only"
                >
                  Filter approval inbox by department
                </label>
                <select
                  id="inbox-department-filter"
                  value={departmentId}
                  onChange={(event) =>
                    updateDepartmentFilter(event.target.value)
                  }
                  disabled={
                    departmentsQuery.isPending || departmentsQuery.isError
                  }
                  className={selectClassName}
                >
                  <option value="">All departments</option>
                  {departments.map((department) => (
                    <option key={department.id} value={department.id}>
                      {department.name}
                      {!department.isActive ? " (Inactive)" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {departmentsQuery.isError && (
            <p role="alert" className="mt-3 text-sm text-destructive">
              {getApprovalsErrorMessage(
                departmentsQuery.error,
                "Unable to load departments for filtering.",
              )}
            </p>
          )}
        </div>

        {inboxQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading pending approvals...
          </div>
        ) : inboxQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load your approval inbox</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void inboxQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Inbox className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasDepartmentFilter
                ? "No pending approvals in this department"
                : "No pending approvals"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasDepartmentFilter
                ? "Try selecting a different department or clear the filter."
                : "You have no requisitions waiting for your decision right now."}
            </p>
            {hasDepartmentFilter && (
              <Button
                type="button"
                variant="outline"
                onClick={() => updateDepartmentFilter("")}
                className="mt-4 h-10 px-4"
              >
                Clear department filter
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
                      Requisition no.
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      Department
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      Requester
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      Requested
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      Approval started
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 text-center font-medium"
                    >
                      Sequence
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      Approval status
                    </th>
                    <th
                      scope="col"
                      className="whitespace-nowrap px-4 py-3 font-medium"
                    >
                      Requisition status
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
                  {items.map((item) => {
                    const requester = getEmployeeReference(
                      employeesQuery.data,
                      item.requestedByEmployeeId,
                    );
                    const departmentName =
                      item.departmentName ||
                      departments.find(
                        (department) =>
                          department.id === item.departmentId,
                      )?.name;
                    const requisitionStatus = toRequisitionStatus(
                      item.requisitionStatus,
                    );

                    return (
                      <tr
                        key={item.stepId}
                        className="hover:bg-muted/30"
                      >
                        <td className="whitespace-nowrap px-4 py-3 font-medium">
                          {item.requisitionNumber || "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {departmentName ?? "—"}
                        </td>
                        <td className="px-4 py-3">
                          {requester ? (
                            <>
                              <span className="block font-medium">
                                {requester.name}
                              </span>
                              <span
                                className="mt-0.5 block font-mono text-xs text-muted-foreground"
                                title={item.requestedByEmployeeId}
                              >
                                {requester.employeeNumber}
                              </span>
                            </>
                          ) : (
                            <span
                              className="font-mono text-xs text-muted-foreground"
                              title={item.requestedByEmployeeId}
                            >
                              {item.requestedByEmployeeId}
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {formatDateTime(item.requisitionRequestedAtUtc)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {formatDateTime(item.approvalStartedAtUtc)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-center tabular-nums">
                          {item.currentSequenceOrder} of {item.totalSteps}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <ApprovalStatusBadge status={item.approvalStatus} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {requisitionStatus ? (
                            <RequisitionStatusBadge
                              status={requisitionStatus}
                            />
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              {item.requisitionStatus || "—"}
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <div className="flex justify-end">
                            <Link
                              to={`/approvals/inbox/${item.requisitionId}`}
                              aria-label={`View requisition ${item.requisitionNumber}`}
                              title="View requisition"
                              className={buttonVariants({
                                variant: "ghost",
                                size: "icon",
                                className: "text-muted-foreground",
                              })}
                            >
                              <Eye
                                className="size-4"
                                aria-hidden="true"
                              />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-border p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Page {page} of {totalPages} · {totalCount} approval
                {totalCount === 1 ? "" : "s"}
              </p>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => goToPage(page - 1)}
                  disabled={page <= 1 || inboxQuery.isFetching}
                  className="h-9 px-3"
                >
                  <ChevronLeft className="size-4" aria-hidden="true" />
                  Previous
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => goToPage(page + 1)}
                  disabled={page >= totalPages || inboxQuery.isFetching}
                  className="h-9 px-3"
                >
                  Next
                  <ChevronRight className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
