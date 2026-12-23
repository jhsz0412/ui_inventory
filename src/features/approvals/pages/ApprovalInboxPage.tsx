import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Eye,
  FileText,
  Inbox,
  LoaderCircle,
  Lock,
  X,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";

import ApprovalStatusBadge from "@/features/approvals/components/ApprovalStatusBadge";
import {
  ApprovalSummaryCard,
  ApprovalTypeBadge,
  ApprovalWorkspaceHeader,
} from "@/features/approvals/components/ApprovalWorkspace";
import { useApprovalInbox } from "@/features/approvals/hooks/use-approvals";
import { APPROVAL_PERMISSIONS } from "@/features/approvals/permissions";
import {
  getApprovalsErrorMessage,
  toPpmpStatus,
  toRequisitionStatus,
} from "@/features/approvals/utils/approval-utils";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { useDepartments } from "@/features/organization/departments/hooks/use-departments";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { PLANNING_PERMISSIONS } from "@/features/planning/shared/permissions";
import PpmpStatusBadge from "@/features/planning/components/PpmpStatusBadge";
import RequisitionStatusBadge from "@/features/requisitions/components/RequisitionStatusBadge";
import { Button, buttonVariants } from "@/components/ui/button";

const PAGE_SIZE = 20;

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto";

export default function ApprovalInboxPage() {
  const { hasPermission } = usePermissions();
  const canRead = hasPermission(APPROVAL_PERMISSIONS.inboxRead);
  const canReadPpmps = hasPermission(PLANNING_PERMISSIONS.ppmpRead);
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

  const departments = [...(departmentsQuery.data ?? [])].sort((left, right) =>
    left.name.localeCompare(right.name),
  );
  const items = inboxQuery.data?.items ?? [];
  const totalCount = inboxQuery.data?.totalCount ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const hasDepartmentFilter = departmentId !== "";
  const summaryUnavailable = inboxQuery.isPending || inboxQuery.isError;
  const requisitionCount = items.filter((item) => item.approvalType !== 2).length;
  const ppmpCount = items.filter((item) => item.approvalType === 2).length;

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
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Requisitions and PPMPs currently waiting for your decision.
          </p>
        </div>

        <div className="flex flex-col items-center rounded-xl border border-border bg-card p-12 text-center shadow-sm">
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
      <ApprovalWorkspaceHeader
        title="My Approval Inbox"
        description="Requisitions and PPMPs currently waiting for your decision. The inbox is limited to your authenticated employee record."
        onRefresh={() => void inboxQuery.refetch()}
        isFetching={inboxQuery.isFetching}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <ApprovalSummaryCard
          label="Pending approvals"
          value={summaryUnavailable ? "—" : String(totalCount)}
          hint="Waiting for your decision"
          icon={Inbox}
        />
        <ApprovalSummaryCard
          label="Requisitions"
          value={summaryUnavailable ? "—" : String(requisitionCount)}
          hint="Shown on this page"
          icon={ClipboardList}
        />
        <ApprovalSummaryCard
          label="PPMPs"
          value={summaryUnavailable ? "—" : String(ppmpCount)}
          hint="Shown on this page"
          icon={FileText}
        />
      </div>

      <div className="rounded-xl border border-border bg-card shadow-sm">
        <div className="border-b border-border p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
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

            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="w-full sm:w-64">
                <label
                  htmlFor="inbox-department-filter"
                  className="mb-1.5 block text-xs font-medium text-muted-foreground"
                >
                  Department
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
                  className={`${selectClassName} sm:w-full`}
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

              {hasDepartmentFilter && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => updateDepartmentFilter("")}
                  className="h-10 px-3"
                >
                  <X className="size-4" aria-hidden="true" />
                  Clear filter
                </Button>
              )}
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
          <div className="flex flex-col items-center p-8 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <Inbox className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">Unable to load your approval inbox</p>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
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
                : "You have no requisitions or PPMPs waiting for your decision right now."}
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
              <table className="w-full min-w-[58rem] text-left text-sm">
                <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">
                      Document
                    </th>
                    <th scope="col" className="px-4 py-3 font-medium">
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
                      Document status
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
                    const departmentName =
                      item.departmentName ||
                      departments.find(
                        (department) =>
                          department.id === item.departmentId,
                      )?.name;
                    const typeLabel = item.approvalType === 2 ? "ppmp" : "requisition";
                    const isPpmp = item.approvalType === 2;
                    const requisitionStatus = isPpmp
                      ? null
                      : toRequisitionStatus(item.subjectStatus);
                    const ppmpStatus = isPpmp
                      ? toPpmpStatus(item.subjectStatus)
                      : null;
                    const detailsPath = isPpmp
                      ? `/planning/ppmps/${item.subjectId}`
                      : `/approvals/inbox/${item.subjectId}`;
                    const canOpen = !isPpmp || canReadPpmps;

                    return (
                      <tr
                        key={item.stepId}
                        className="align-top hover:bg-muted/30"
                      >
                        <td className="px-4 py-3">
                          <p className="font-semibold">
                            {item.subjectNumber || "—"}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            <ApprovalTypeBadge
                              approvalType={item.approvalType}
                            />
                            <span className="text-xs text-muted-foreground">
                              {departmentName ?? "—"}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {item.requestedByEmployeeName ?? "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-xs">
                          <p>{formatDateTime(item.requestedAtUtc)}</p>
                          <p className="mt-1 text-muted-foreground">
                            Approval started{" "}
                            {formatDateTime(item.approvalStartedAtUtc)}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-center">
                          <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs font-medium tabular-nums text-muted-foreground">
                            {item.currentSequenceOrder} of {item.totalSteps}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <ApprovalStatusBadge status={item.approvalStatus} />
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          {isPpmp ? (
                            ppmpStatus ? (
                              <PpmpStatusBadge status={ppmpStatus} />
                            ) : (
                              <span className="text-sm text-muted-foreground">
                                {item.subjectStatus || "—"}
                              </span>
                            )
                          ) : requisitionStatus ? (
                            <RequisitionStatusBadge
                              status={requisitionStatus}
                            />
                          ) : (
                            <span className="text-sm text-muted-foreground">
                              {item.subjectStatus || "—"}
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <div className="flex justify-end">
                            {canOpen ? (
                              <Link
                                to={detailsPath}
                                aria-label={`View ${typeLabel} ${item.subjectNumber}`}
                                title={`View ${typeLabel}`}
                                className={buttonVariants({
                                  variant: "outline",
                                  size: "sm",
                                  className: "gap-1.5",
                                })}
                              >
                                <Eye
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                                View
                              </Link>
                            ) : (
                              <span
                                className="text-muted-foreground"
                                title="You do not have permission to open PPMPs."
                              >
                                —
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <nav
              aria-label="Approval inbox pagination"
              className="flex flex-col gap-3 border-t border-border p-4 sm:flex-row sm:items-center sm:justify-between"
            >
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
            </nav>
          </>
        )}
      </div>
    </section>
  );
}
