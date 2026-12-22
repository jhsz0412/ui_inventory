import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  LoaderCircle,
  Plus,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import CreatePpmpForm from "@/features/planning/components/CreatePpmpForm";
import PlanningCatalogToolbar from "@/features/planning/components/PlanningCatalogToolbar";
import PlanningSpreadsheetActions from "@/features/planning/components/PlanningSpreadsheetActions";
import PpmpRowActionsMenu from "@/features/planning/components/PpmpRowActionsMenu";
import PpmpStatusBadge from "@/features/planning/components/PpmpStatusBadge";
import { exportPpmps } from "@/features/planning/api/planning-spreadsheet-api";
import { useFiscalYears } from "@/features/planning/hooks/use-fiscal-years";
import { usePpmps } from "@/features/planning/hooks/use-ppmps";
import { PLANNING_PERMISSIONS } from "@/features/planning/shared/permissions";
import { formatAmount } from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import type { PpmpStatus } from "@/features/planning/types/ppmp";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { useDepartments } from "@/features/organization/departments/hooks/use-departments";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type StatusFilter = PpmpStatus | "all";

const filterSelectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto";

export default function PpmpsPage() {
  const navigate = useNavigate();
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission(PLANNING_PERMISSIONS.ppmpCreate);
  const canRead = hasPermission(PLANNING_PERMISSIONS.ppmpRead);
  const canUpdate = hasPermission(PLANNING_PERMISSIONS.ppmpUpdate);
  const canViewUtilization = hasPermission(
    PLANNING_PERMISSIONS.utilizationRead,
  );

  const [search, setSearch] = useState("");
  const [fiscalYearId, setFiscalYearId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    if (!successMessage) return;

    const timeout = window.setTimeout(() => setSuccessMessage(""), 4000);
    return () => window.clearTimeout(timeout);
  }, [successMessage]);

  const fiscalYearsQuery = useFiscalYears();
  const departmentsQuery = useDepartments();

  const queryFilter = useMemo(
    () => ({
      fiscalYearId: fiscalYearId || undefined,
      departmentId: departmentId || undefined,
    }),
    [fiscalYearId, departmentId],
  );

  const exportFilter = useMemo(
    () => ({
      ...queryFilter,
      status: status === "all" ? undefined : status,
    }),
    [queryFilter, status],
  );

  const ppmpsQuery = usePpmps(queryFilter);

  const fiscalYearById = useMemo(
    () =>
      new Map(
        (fiscalYearsQuery.data ?? []).map((fiscalYear) => [
          fiscalYear.id,
          fiscalYear,
        ]),
      ),
    [fiscalYearsQuery.data],
  );

  const departmentById = useMemo(
    () =>
      new Map(
        (departmentsQuery.data ?? []).map((department) => [
          department.id,
          department,
        ]),
      ),
    [departmentsQuery.data],
  );

  const ppmps = useMemo(() => ppmpsQuery.data ?? [], [ppmpsQuery.data]);

  const statusCounts = useMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: ppmps.length,
      Draft: 0,
      Submitted: 0,
      ReturnedForRevision: 0,
      Approved: 0,
      Rejected: 0,
    };

    for (const ppmp of ppmps) {
      counts[ppmp.status] += 1;
    }

    return counts;
  }, [ppmps]);

  const filteredPpmps = useMemo(() => {
    const query = search.trim().toLowerCase();

    return ppmps.filter((ppmp) => {
      if (status !== "all" && ppmp.status !== status) {
        return false;
      }

      if (!query) return true;

      const fiscalYear = fiscalYearById.get(ppmp.fiscalYearId);
      const department = departmentById.get(ppmp.departmentId);

      return (
        ppmp.code.toLowerCase().includes(query) ||
        (ppmp.description ?? "").toLowerCase().includes(query) ||
        (fiscalYear?.code.toLowerCase().includes(query) ?? false) ||
        (fiscalYear?.name.toLowerCase().includes(query) ?? false) ||
        (department?.name.toLowerCase().includes(query) ?? false)
      );
    });
  }, [ppmps, search, status, fiscalYearById, departmentById]);

  const hasFilters =
    search.trim() !== "" ||
    fiscalYearId !== "" ||
    departmentId !== "" ||
    status !== "all";

  const loadErrorMessage = ppmpsQuery.isError
    ? getApiErrorMessage(ppmpsQuery.error, "Unable to load PPMPS.")
    : "";

  function clearFilters() {
    setSearch("");
    setFiscalYearId("");
    setDepartmentId("");
    setStatus("all");
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">PLANNING</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            PPMP Management
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Prepare, submit, and monitor department procurement plans.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canCreate && (
            <Button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="h-10 gap-2 px-4"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add PPMP
            </Button>
          )}

          <PlanningSpreadsheetActions
            resource="ppmps"
            exportFile={canRead ? () => exportPpmps(exportFilter) : undefined}
            canImport={canRead && canCreate && canUpdate}
            onRefresh={() => void ppmpsQuery.refetch()}
            isRefreshing={ppmpsQuery.isFetching}
            onSuccess={setSuccessMessage}
          />
        </div>
      </div>

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      )}

      <div className="rounded-xl border border-border bg-card">
        <PlanningCatalogToolbar
          label="PPMPs"
          placeholder="Search code, description, year, or department..."
          search={search}
          onSearchChange={setSearch}
          status={status}
          onStatusChange={setStatus}
          statusOptions={[
            {
              value: "all",
              label: "All",
              count: ppmpsQuery.isSuccess ? statusCounts.all : undefined,
            },
            {
              value: "Draft",
              label: "Draft",
              count: ppmpsQuery.isSuccess ? statusCounts.Draft : undefined,
            },
            {
              value: "Submitted",
              label: "Approval in progress",
              count: ppmpsQuery.isSuccess ? statusCounts.Submitted : undefined,
            },
            {
              value: "ReturnedForRevision",
              label: "Returned for revision",
              count: ppmpsQuery.isSuccess
                ? statusCounts.ReturnedForRevision
                : undefined,
            },
            {
              value: "Approved",
              label: "Approved",
              count: ppmpsQuery.isSuccess ? statusCounts.Approved : undefined,
            },
            {
              value: "Rejected",
              label: "Rejected",
              count: ppmpsQuery.isSuccess ? statusCounts.Rejected : undefined,
            },
          ]}
          filtered={filteredPpmps.length}
          total={ppmps.length}
          isPending={ppmpsQuery.isPending}
          hasFilters={hasFilters}
          onClear={clearFilters}
        >
          <div>
            <label htmlFor="ppmp-filter-fiscal-year" className="sr-only">
              Filter PPMPs by fiscal year
            </label>
            <select
              id="ppmp-filter-fiscal-year"
              value={fiscalYearId}
              onChange={(event) => setFiscalYearId(event.target.value)}
              className={filterSelectClassName}
              disabled={fiscalYearsQuery.isPending}
            >
              <option value="">All fiscal years</option>
              {(fiscalYearsQuery.data ?? []).map((fiscalYear) => (
                <option key={fiscalYear.id} value={fiscalYear.id}>
                  {fiscalYear.code} — {fiscalYear.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ppmp-filter-department" className="sr-only">
              Filter PPMPs by department
            </label>
            <select
              id="ppmp-filter-department"
              value={departmentId}
              onChange={(event) => setDepartmentId(event.target.value)}
              className={filterSelectClassName}
              disabled={departmentsQuery.isPending}
            >
              <option value="">All departments</option>
              {(departmentsQuery.data ?? []).map((department) => (
                <option key={department.id} value={department.id}>
                  {department.code} — {department.name}
                </option>
              ))}
            </select>
          </div>
        </PlanningCatalogToolbar>

        {ppmpsQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading PPMPS...
          </div>
        ) : ppmpsQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load PPMPS</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void ppmpsQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : filteredPpmps.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ClipboardList className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters ? "No matching PPMPS" : "No PPMPS yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try adjusting your search, fiscal year, department, or status filter."
                : "Create a department PPMP to start planning procurement."}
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
              <Button
                type="button"
                onClick={() => setIsCreateOpen(true)}
                className="mt-4 h-10 gap-2 px-4"
              >
                <Plus className="size-4" aria-hidden="true" />
                Add PPMP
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
                    PPMP
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Fiscal year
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
                    Status
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 text-right font-medium"
                  >
                    Total estimated budget
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Submitted
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Approved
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
                {filteredPpmps.map((ppmp) => {
                  const fiscalYear = fiscalYearById.get(ppmp.fiscalYearId);
                  const department = departmentById.get(ppmp.departmentId);

                  return (
                    <tr key={ppmp.id} className="hover:bg-muted/30">
                      <th scope="row" className="px-4 py-3 text-left font-normal">
                        <div className="flex min-w-52 items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <ClipboardList
                              className="size-4"
                              aria-hidden="true"
                            />
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium">{ppmp.code}</p>
                            <p
                              className="mt-0.5 max-w-xs truncate text-xs text-muted-foreground"
                              title={ppmp.description ?? ""}
                            >
                              {ppmp.description || "No description"}
                            </p>
                          </div>
                        </div>
                      </th>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {fiscalYear
                          ? `${fiscalYear.code} — ${fiscalYear.name}`
                          : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {department ? department.name : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <PpmpStatusBadge status={ppmp.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                        {formatAmount(ppmp.totalEstimatedBudget)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {ppmp.submittedAtUtc
                          ? formatDateTime(ppmp.submittedAtUtc)
                          : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {ppmp.approvedAtUtc
                          ? formatDateTime(ppmp.approvedAtUtc)
                          : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex justify-end">
                          <PpmpRowActionsMenu
                            ppmpLabel={ppmp.code}
                            canViewUtilization={
                              canViewUtilization && ppmp.status === "Approved"
                            }
                            onViewDetails={() =>
                              navigate(`/planning/ppmps/${ppmp.id}`)
                            }
                            onViewUtilization={() =>
                              navigate(`/planning/ppmps/${ppmp.id}/utilization`)
                            }
                          />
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

      {canCreate && isCreateOpen && (
        <Dialog
          open
          onOpenChange={(open) => {
            if (!open) setIsCreateOpen(false);
          }}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create PPMP</DialogTitle>
              <DialogDescription>
                Select the fiscal year and department for the new procurement
                plan.
              </DialogDescription>
            </DialogHeader>

            <CreatePpmpForm
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={(ppmp) => {
                setIsCreateOpen(false);
                navigate(`/planning/ppmps/${ppmp.id}`);
              }}
            />
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}
