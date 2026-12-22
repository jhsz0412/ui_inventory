import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  Eye,
  LoaderCircle,
  Plus,
  TrendingUp,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import CreatePpmpForm from "@/features/planning/components/CreatePpmpForm";
import PpmpStatusBadge from "@/features/planning/components/PpmpStatusBadge";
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
import { exportPpmps } from "@/features/planning/api/planning-spreadsheet-api";
import PlanningSpreadsheetActions from "@/features/planning/components/PlanningSpreadsheetActions";

type StatusFilter = PpmpStatus | "all";

const filterSelectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

const filterFieldClassName = "flex min-w-44 flex-1 flex-col gap-1 sm:flex-none";

const statusOptions: PpmpStatus[] = [
  "Draft",
  "Submitted",
  "ReturnedForRevision",
  "Approved",
  "Rejected",
];

const statusLabels: Record<PpmpStatus, string> = {
  Draft: "Draft",
  Submitted: "Approval in progress",
  ReturnedForRevision: "Returned for revision",
  Approved: "Approved",
  Rejected: "Rejected",
};

export default function PpmpsPage() {
  const navigate = useNavigate();
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission(PLANNING_PERMISSIONS.ppmpCreate);
  const canRead = hasPermission(PLANNING_PERMISSIONS.ppmpRead);
  const canUpdate = hasPermission(PLANNING_PERMISSIONS.ppmpUpdate);
  const canViewUtilization = hasPermission(
    PLANNING_PERMISSIONS.utilizationRead,
  );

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

  const filter = useMemo(
    () => ({
      fiscalYearId: fiscalYearId || undefined,
      departmentId: departmentId || undefined,
      status: status === "all" ? undefined : status,
    }),
    [fiscalYearId, departmentId, status],
  );

  const ppmpsQuery = usePpmps(filter);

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

  const ppmps = ppmpsQuery.data ?? [];
  const hasFilters =
    fiscalYearId !== "" || departmentId !== "" || status !== "all";

  const loadErrorMessage = ppmpsQuery.isError
    ? getApiErrorMessage(ppmpsQuery.error, "Unable to load PPMPS.")
    : "";

  function clearFilters() {
    setFiscalYearId("");
    setDepartmentId("");
    setStatus("all");
  }

  return (
    <section className="space-y-6">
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

        <div className="flex flex-wrap gap-2">
          <PlanningSpreadsheetActions
            resource="ppmps"
            exportFile={canRead ? () => exportPpmps(filter) : undefined}
            canImport={canRead && canCreate && canUpdate}
            onAdd={canCreate ? () => setIsCreateOpen(true) : undefined}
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
        <div className="border-b border-border p-4">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
            <div>
              <h2 className="font-semibold">PPMP records</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {ppmpsQuery.isPending
                  ? "Loading PPMPS..."
                  : `${ppmps.length} PPMP${ppmps.length === 1 ? "" : "s"}`}
              </p>
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className={filterFieldClassName}>
                <label
                  htmlFor="ppmp-filter-fiscal-year"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  Fiscal year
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

              <div className={filterFieldClassName}>
                <label
                  htmlFor="ppmp-filter-department"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  Department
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

              <div className={filterFieldClassName}>
                <label
                  htmlFor="ppmp-filter-status"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  Status
                </label>
                <select
                  id="ppmp-filter-status"
                  value={status}
                  onChange={(event) =>
                    setStatus(event.target.value as StatusFilter)
                  }
                  className={filterSelectClassName}
                >
                  <option value="all">All statuses</option>
                  {statusOptions.map((option) => (
                    <option key={option} value={option}>
                      {statusLabels[option]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {hasFilters && (
            <Button
              type="button"
              variant="ghost"
              onClick={clearFilters}
              className="mt-3 h-9 px-3 text-sm"
            >
              Clear filters
            </Button>
          )}
        </div>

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
        ) : ppmps.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ClipboardList className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters ? "No matching PPMPS" : "No PPMPS yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try adjusting the fiscal year, department, or status filters."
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
                onClick={() => setIsCreateOpen(true)}
                className="mt-4 h-10 px-4"
              >
                <Plus className="size-4" aria-hidden="true" />
                Create PPMP
              </Button>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    PPMP code
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Fiscal year
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Department
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Total estimated budget
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Submitted
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Approved
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {ppmps.map((ppmp) => {
                  const fiscalYear = fiscalYearById.get(ppmp.fiscalYearId);
                  const department = departmentById.get(ppmp.departmentId);

                  return (
                    <tr key={ppmp.id} className="hover:bg-muted/30">
                      <td className="whitespace-nowrap px-4 py-3 font-medium">
                        {ppmp.code}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {fiscalYear
                          ? `${fiscalYear.code} — ${fiscalYear.name}`
                          : "—"}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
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
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              navigate(`/planning/ppmps/${ppmp.id}`)
                            }
                            aria-label={`View ${ppmp.code}`}
                            title="View PPMP details"
                            className="text-muted-foreground"
                          >
                            <Eye className="size-4" aria-hidden="true" />
                          </Button>

                          {canViewUtilization &&
                            ppmp.status === "Approved" && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() =>
                                  navigate(
                                    `/planning/ppmps/${ppmp.id}/utilization`,
                                  )
                                }
                                aria-label={`View utilization for ${ppmp.code}`}
                                title="View utilization"
                                className="text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400"
                              >
                                <TrendingUp
                                  className="size-4"
                                  aria-hidden="true"
                                />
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
