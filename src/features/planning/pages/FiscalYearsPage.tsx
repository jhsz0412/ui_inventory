import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  CircleOff,
  Eye,
  LoaderCircle,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Unlock,
} from "lucide-react";

import EditFiscalYearDialog from "@/features/planning/components/EditFiscalYearDialog";
import FiscalYearActionDialog, {
  type FiscalYearAction,
} from "@/features/planning/components/FiscalYearActionDialog";
import FiscalYearDetailsDialog from "@/features/planning/components/FiscalYearDetailsDialog";
import FiscalYearForm from "@/features/planning/components/FiscalYearForm";
import FiscalYearStatusBadge from "@/features/planning/components/FiscalYearStatusBadge";
import { useFiscalYears } from "@/features/planning/hooks/use-fiscal-years";
import { PLANNING_PERMISSIONS } from "@/features/planning/shared/permissions";
import { formatDateOnly } from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import type { FiscalYear } from "@/features/planning/types/fiscal-year";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import StatCard from "@/features/organization/shared/components/StatCard";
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
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type StatusFilter = "all" | "open" | "closed";

const filterSelectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto";

const actionSuccessMessages: Record<FiscalYearAction, string> = {
  open: "Fiscal year opened successfully.",
  close: "Fiscal year closed successfully.",
  delete: "Fiscal year deleted successfully.",
};

export default function FiscalYearsPage() {
  const { hasPermission } = usePermissions();
  const canCreate = hasPermission(PLANNING_PERMISSIONS.fiscalYearsCreate);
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
    <section className="space-y-6">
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

        <div className="flex flex-wrap gap-2">
          {canCreate && (
            <Button
              onClick={() => setIsCreateOpen(true)}
              className="h-10 px-4"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add fiscal year
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => void fiscalYearsQuery.refetch()}
            disabled={fiscalYearsQuery.isFetching}
            className="h-10 px-4"
          >
            <RefreshCw
              className={cn(
                "size-4",
                fiscalYearsQuery.isFetching && "animate-spin",
              )}
              aria-hidden="true"
            />
            {fiscalYearsQuery.isFetching ? "Refreshing..." : "Refresh"}
          </Button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard
          label="Total fiscal years"
          value={fiscalYearsQuery.isSuccess ? fiscalYears.length : "—"}
          icon={CalendarDays}
        />
        <StatCard
          label="Open"
          value={fiscalYearsQuery.isSuccess ? openCount : "—"}
          icon={CheckCircle2}
          valueClassName="text-emerald-700 dark:text-emerald-400"
        />
        <StatCard
          label="Closed"
          value={fiscalYearsQuery.isSuccess ? closedCount : "—"}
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
              <h2 className="font-semibold">Fiscal year directory</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {fiscalYearsQuery.isPending
                  ? "Loading fiscal years..."
                  : `${filteredFiscalYears.length} of ${fiscalYears.length} fiscal years`}
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative">
                <label htmlFor="fiscal-year-search" className="sr-only">
                  Search fiscal years by code or name
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="fiscal-year-search"
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search code or name..."
                  className="h-10 pl-9 sm:w-64"
                />
              </div>

              <div>
                <label htmlFor="fiscal-year-status" className="sr-only">
                  Filter fiscal years by status
                </label>
                <select
                  id="fiscal-year-status"
                  value={statusFilter}
                  onChange={(event) =>
                    setStatusFilter(event.target.value as StatusFilter)
                  }
                  className={filterSelectClassName}
                >
                  <option value="all">All statuses</option>
                  <option value="open">Open</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
            </div>
          </div>
        </div>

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
                ? "Try adjusting your search or filters."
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
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Code
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Name
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Start date
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    End date
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Active
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Created
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {filteredFiscalYears.map((fiscalYear) => {
                  const isOpen = fiscalYear.status === "Open";

                  return (
                    <tr key={fiscalYear.id} className="hover:bg-muted/30">
                      <td className="whitespace-nowrap px-4 py-3 font-medium">
                        {fiscalYear.code}
                      </td>
                      <td className="px-4 py-3">{fiscalYear.name}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {formatDateOnly(fiscalYear.startDate)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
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
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setDetailsFiscalYearId(fiscalYear.id)}
                            aria-label={`View details for ${fiscalYear.name}`}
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
                              onClick={() => setEditFiscalYearId(fiscalYear.id)}
                              aria-label={`Edit ${fiscalYear.name}`}
                              title="Edit fiscal year"
                              className="text-muted-foreground"
                            >
                              <Pencil className="size-4" aria-hidden="true" />
                            </Button>
                          )}

                          {canUpdate && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setPendingAction({
                                  fiscalYear,
                                  action: isOpen ? "close" : "open",
                                })
                              }
                              aria-label={
                                isOpen
                                  ? `Close ${fiscalYear.name}`
                                  : `Open ${fiscalYear.name}`
                              }
                              title={
                                isOpen
                                  ? "Close fiscal year"
                                  : "Open fiscal year"
                              }
                              className={
                                isOpen
                                  ? "text-amber-700 hover:bg-amber-500/10 hover:text-amber-700 dark:text-amber-400"
                                  : "text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-700 dark:text-emerald-400"
                              }
                            >
                              {isOpen ? (
                                <Lock className="size-4" aria-hidden="true" />
                              ) : (
                                <Unlock className="size-4" aria-hidden="true" />
                              )}
                            </Button>
                          )}

                          {canDelete && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setPendingAction({
                                  fiscalYear,
                                  action: "delete",
                                })
                              }
                              aria-label={`Delete ${fiscalYear.name}`}
                              title="Delete fiscal year"
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="size-4" aria-hidden="true" />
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

      {editFiscalYearId && (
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
