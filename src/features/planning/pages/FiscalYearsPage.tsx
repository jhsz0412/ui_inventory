import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  LoaderCircle,
  Plus,
} from "lucide-react";

import EditFiscalYearDialog from "@/features/planning/components/EditFiscalYearDialog";
import FiscalYearActionDialog, {
  type FiscalYearAction,
} from "@/features/planning/components/FiscalYearActionDialog";
import FiscalYearDetailsDialog from "@/features/planning/components/FiscalYearDetailsDialog";
import FiscalYearForm from "@/features/planning/components/FiscalYearForm";
import FiscalYearRowActionsMenu from "@/features/planning/components/FiscalYearRowActionsMenu";
import FiscalYearStatusBadge from "@/features/planning/components/FiscalYearStatusBadge";
import PlanningCatalogToolbar from "@/features/planning/components/PlanningCatalogToolbar";
import PlanningSpreadsheetActions from "@/features/planning/components/PlanningSpreadsheetActions";
import { exportFiscalYears } from "@/features/planning/api/planning-spreadsheet-api";
import { useFiscalYears } from "@/features/planning/hooks/use-fiscal-years";
import { PLANNING_PERMISSIONS } from "@/features/planning/shared/permissions";
import { formatDateOnly } from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import type { FiscalYear } from "@/features/planning/types/fiscal-year";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type StatusFilter = "all" | "open" | "closed";

const actionSuccessMessages: Record<FiscalYearAction, string> = {
  open: "Fiscal year opened successfully.",
  close: "Fiscal year closed successfully.",
  delete: "Fiscal year deleted successfully.",
};

export default function FiscalYearsPage() {
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission(PLANNING_PERMISSIONS.fiscalYearsCreate);
  const canRead = hasPermission(PLANNING_PERMISSIONS.fiscalYearsRead);
  const canUpdate = hasPermission(PLANNING_PERMISSIONS.fiscalYearsUpdate);
  const canDelete = hasPermission(PLANNING_PERMISSIONS.fiscalYearsDelete);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editFiscalYearId, setEditFiscalYearId] = useState<string | null>(null);
  const [detailsFiscalYearId, setDetailsFiscalYearId] = useState<string | null>(
    null,
  );
  const [pendingAction, setPendingAction] = useState<{
    fiscalYear: FiscalYear;
    action: FiscalYearAction;
  } | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const fiscalYearsQuery = useFiscalYears();
  const fiscalYears = useMemo(
    () => fiscalYearsQuery.data ?? [],
    [fiscalYearsQuery.data],
  );

  const filteredFiscalYears = useMemo(() => {
    const query = search.trim().toLowerCase();

    return fiscalYears.filter((fiscalYear) => {
      if (statusFilter === "open" && fiscalYear.status !== "Open") {
        return false;
      }

      if (statusFilter === "closed" && fiscalYear.status !== "Closed") {
        return false;
      }

      if (!query) return true;

      return (
        fiscalYear.code.toLowerCase().includes(query) ||
        fiscalYear.name.toLowerCase().includes(query)
      );
    });
  }, [fiscalYears, search, statusFilter]);

  const openCount = useMemo(
    () => fiscalYears.filter((fiscalYear) => fiscalYear.status === "Open").length,
    [fiscalYears],
  );
  const closedCount = fiscalYears.length - openCount;
  const hasFilters = search.trim() !== "" || statusFilter !== "all";

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
  }

  function handleCreateSuccess() {
    setIsCreateOpen(false);
    setSuccessMessage("Fiscal year created successfully.");
  }

  function handleEditSuccess() {
    setEditFiscalYearId(null);
    setSuccessMessage("Fiscal year updated successfully.");
  }

  function handleActionSuccess(action: FiscalYearAction) {
    setPendingAction(null);
    setSuccessMessage(actionSuccessMessages[action]);
  }

  const loadErrorMessage = fiscalYearsQuery.isError
    ? getApiErrorMessage(
        fiscalYearsQuery.error,
        "Unable to load fiscal years.",
      )
    : "";

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">PLANNING</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Fiscal Years
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage fiscal year periods used by PPMP planning and requisitions.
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
              Add fiscal year
            </Button>
          )}

          <PlanningSpreadsheetActions
            resource="fiscal-years"
            exportFile={
              canRead ? () => exportFiscalYears(search, statusFilter) : undefined
            }
            canImport={canRead && canCreate && canUpdate}
            onRefresh={() => void fiscalYearsQuery.refetch()}
            isRefreshing={fiscalYearsQuery.isFetching}
            onSuccess={setSuccessMessage}
          />
        </div>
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
        <PlanningCatalogToolbar
          label="fiscal years"
          placeholder="Search code or name..."
          search={search}
          onSearchChange={setSearch}
          status={statusFilter}
          onStatusChange={setStatusFilter}
          statusOptions={[
            {
              value: "all",
              label: "All",
              count: fiscalYearsQuery.isSuccess ? fiscalYears.length : undefined,
            },
            {
              value: "open",
              label: "Open",
              count: fiscalYearsQuery.isSuccess ? openCount : undefined,
            },
            {
              value: "closed",
              label: "Closed",
              count: fiscalYearsQuery.isSuccess ? closedCount : undefined,
            },
          ]}
          filtered={filteredFiscalYears.length}
          total={fiscalYears.length}
          isPending={fiscalYearsQuery.isPending}
          hasFilters={hasFilters}
          onClear={clearFilters}
        />

        {fiscalYearsQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading fiscal years...
          </div>
        ) : fiscalYearsQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load fiscal years</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void fiscalYearsQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : filteredFiscalYears.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <CalendarDays className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {hasFilters ? "No matching fiscal years" : "No fiscal years yet"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {hasFilters
                ? "Try adjusting your search or status filter."
                : "Create a fiscal year before preparing department PPMPS."}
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
                Add fiscal year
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
                    Fiscal year
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Period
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
                    Active
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-4 py-3 font-medium"
                  >
                    Created date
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
                {filteredFiscalYears.map((fiscalYear) => {
                  const isOpen = fiscalYear.status === "Open";

                  return (
                    <tr key={fiscalYear.id} className="hover:bg-muted/30">
                      <th scope="row" className="px-4 py-3 text-left font-normal">
                        <div className="flex min-w-48 items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <CalendarDays className="size-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium">{fiscalYear.name}</p>
                            <p className="mt-0.5 font-mono text-xs text-muted-foreground">
                              {fiscalYear.code}
                            </p>
                          </div>
                        </div>
                      </th>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {formatDateOnly(fiscalYear.startDate)} –{" "}
                        {formatDateOnly(fiscalYear.endDate)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <FiscalYearStatusBadge status={fiscalYear.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <StatusBadge isActive={fiscalYear.isActive} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {formatDateTime(fiscalYear.createdAtUtc)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex justify-end">
                          <FiscalYearRowActionsMenu
                            fiscalYearLabel={fiscalYear.name}
                            isOpen={isOpen}
                            canUpdate={canUpdate}
                            canDelete={canDelete}
                            onViewDetails={() =>
                              setDetailsFiscalYearId(fiscalYear.id)
                            }
                            onEdit={() =>
                              setEditFiscalYearId(fiscalYear.id)
                            }
                            onToggleStatus={() =>
                              setPendingAction({
                                fiscalYear,
                                action: isOpen ? "close" : "open",
                              })
                            }
                            onDelete={() =>
                              setPendingAction({ fiscalYear, action: "delete" })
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
              <DialogTitle>Add fiscal year</DialogTitle>
              <DialogDescription>
                Create a fiscal year period. Fields marked * are required.
              </DialogDescription>
            </DialogHeader>

            <FiscalYearForm
              onCancel={() => setIsCreateOpen(false)}
              onSuccess={handleCreateSuccess}
            />
          </DialogContent>
        </Dialog>
      )}

      {canUpdate && editFiscalYearId && (
        <EditFiscalYearDialog
          fiscalYearId={editFiscalYearId}
          onClose={() => setEditFiscalYearId(null)}
          onSuccess={handleEditSuccess}
        />
      )}

      {detailsFiscalYearId && (
        <FiscalYearDetailsDialog
          fiscalYearId={detailsFiscalYearId}
          onClose={() => setDetailsFiscalYearId(null)}
        />
      )}

      {pendingAction && (
        <FiscalYearActionDialog
          fiscalYear={pendingAction.fiscalYear}
          action={pendingAction.action}
          onClose={() => setPendingAction(null)}
          onSuccess={handleActionSuccess}
        />
      )}
    </section>
  );
}
