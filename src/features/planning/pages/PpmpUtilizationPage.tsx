import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ClipboardList,
  Eye,
  LoaderCircle,
  Lock,
  Wallet,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";

import PpmpItemUtilizationDialog from "@/features/planning/components/PpmpItemUtilizationDialog";
import PpmpStatusBadge from "@/features/planning/components/PpmpStatusBadge";
import { useFiscalYears } from "@/features/planning/hooks/use-fiscal-years";
import { usePpmp, usePpmpUtilization } from "@/features/planning/hooks/use-ppmps";
import { PLANNING_PERMISSIONS } from "@/features/planning/shared/permissions";
import {
  formatAmount,
  formatQuantity,
  getUsagePercent,
} from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { useDepartments } from "@/features/organization/departments/hooks/use-departments";
import StatCard from "@/features/organization/shared/components/StatCard";
import { Button } from "@/components/ui/button";

type UsageBarProps = {
  approved: number;
  reserved: number;
  fulfilled: number;
};

function UsageBar({ approved, reserved, fulfilled }: UsageBarProps) {
  return (
    <div
      className="flex h-2 w-full overflow-hidden rounded-full bg-muted"
      role="img"
      aria-label={`${getUsagePercent(fulfilled, approved).toFixed(
        0,
      )}% fulfilled and ${getUsagePercent(reserved, approved).toFixed(
        0,
      )}% reserved`}
    >
      <div
        className="bg-emerald-500"
        style={{ width: `${getUsagePercent(fulfilled, approved)}%` }}
      />
      <div
        className="bg-amber-500"
        style={{ width: `${getUsagePercent(reserved, approved)}%` }}
      />
    </div>
  );
}

export default function PpmpUtilizationPage() {
  const { ppmpId } = useParams<{ ppmpId: string }>();
  const { hasPermission } = usePermissions();
  const canView = hasPermission(PLANNING_PERMISSIONS.utilizationRead);

  const ppmpQuery = usePpmp(ppmpId ?? null);
  const utilizationQuery = usePpmpUtilization(ppmpId ?? null, canView);
  const fiscalYearsQuery = useFiscalYears();
  const departmentsQuery = useDepartments();
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const utilization = utilizationQuery.data;

  const fiscalYear = useMemo(
    () =>
      (fiscalYearsQuery.data ?? []).find(
        (item) => item.id === utilization?.fiscalYearId,
      ),
    [fiscalYearsQuery.data, utilization?.fiscalYearId],
  );

  const department = useMemo(
    () =>
      (departmentsQuery.data ?? []).find(
        (item) => item.id === utilization?.departmentId,
      ),
    [departmentsQuery.data, utilization?.departmentId],
  );

  if (!canView) {
    return (
      <section className="space-y-6">
        <Link
          to="/planning/ppmps"
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to PPMPS
        </Link>
        <div className="flex flex-col items-center rounded-xl border border-border bg-card p-12 text-center">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-medium">Utilization access required</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            You do not have permission to view PPMP utilization. Ask an
            administrator for the planning.ppmp.utilization.read permission.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      <div>
        <Link
          to={ppmpId ? `/planning/ppmps/${ppmpId}` : "/planning/ppmps"}
          className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to PPMP details
        </Link>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">PPMP UTILIZATION</p>
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">
              {utilization?.code ?? ppmpQuery.data?.code ?? "PPMP Utilization"}
            </h1>
            {utilization && <PpmpStatusBadge status={utilization.status} />}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">
            {fiscalYear
              ? `${fiscalYear.code} — ${fiscalYear.name}`
              : "Approved budgets, reservations, and fulfilled commitments."}
            {department ? ` · ${department.name}` : ""}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() => {
            void ppmpQuery.refetch();
            void utilizationQuery.refetch();
          }}
          disabled={utilizationQuery.isFetching}
          className="h-10 px-4"
        >
          {utilizationQuery.isFetching ? "Refreshing..." : "Refresh"}
        </Button>
      </div>

      {utilizationQuery.isPending ? (
        <div
          role="status"
          className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card p-12 text-sm text-muted-foreground"
        >
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Loading utilization...
        </div>
      ) : utilizationQuery.isError ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <p className="font-medium">Unable to load PPMP utilization</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {getApiErrorMessage(
              utilizationQuery.error,
              "An unexpected error occurred.",
            )}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => void utilizationQuery.refetch()}
            className="mt-4 h-10 px-4"
          >
            Try again
          </Button>
        </div>
      ) : !utilization ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center">
          <p className="font-medium">No utilization data is available</p>
        </div>
      ) : (
        <>
          {utilization.status !== "Approved" && (
            <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300">
              Utilization is based on the approved baseline. This PPMP is
              currently {utilization.status.toLowerCase()}.
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Approved budget"
              value={formatAmount(utilization.approvedBudget)}
              icon={Wallet}
            />
            <StatCard
              label="Reserved budget"
              value={formatAmount(utilization.reservedBudget)}
              icon={ClipboardList}
              valueClassName="text-amber-700 dark:text-amber-400"
            />
            <StatCard
              label="Fulfilled budget"
              value={formatAmount(utilization.fulfilledBudget)}
              icon={ClipboardList}
              valueClassName="text-emerald-700 dark:text-emerald-400"
            />
            <StatCard
              label="Remaining budget"
              value={formatAmount(utilization.remainingBudget)}
              icon={Wallet}
            />
          </div>

          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">Budget utilization</h2>
              <span className="text-sm text-muted-foreground">
                {getUsagePercent(
                  utilization.reservedBudget + utilization.fulfilledBudget,
                  utilization.approvedBudget,
                ).toFixed(1)}
                % committed
              </span>
            </div>

            <div className="mt-4">
              <div
                className="flex h-3 w-full overflow-hidden rounded-full bg-muted"
                role="img"
                aria-label="Reserved and fulfilled budget usage"
              >
                <div
                  className="bg-emerald-500"
                  style={{
                    width: `${getUsagePercent(
                      utilization.fulfilledBudget,
                      utilization.approvedBudget,
                    )}%`,
                  }}
                />
                <div
                  className="bg-amber-500"
                  style={{
                    width: `${getUsagePercent(
                      utilization.reservedBudget,
                      utilization.approvedBudget,
                    )}%`,
                  }}
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-emerald-500" />
                  Fulfilled {formatAmount(utilization.fulfilledBudget)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-amber-500" />
                  Reserved {formatAmount(utilization.reservedBudget)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2 rounded-full bg-muted" />
                  Remaining {formatAmount(utilization.remainingBudget)}
                </span>
              </div>
            </div>

            <p className="mt-4 text-xs text-muted-foreground">
              Reserved amounts are outstanding requisition commitments.
              Fulfilled amounts are quantities already issued.
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card">
            <div className="border-b border-border p-4">
              <h2 className="font-semibold">Item-level utilization</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {utilization.items.length} approved item
                {utilization.items.length === 1 ? "" : "s"}
              </p>
            </div>

            {utilization.items.length === 0 ? (
              <div className="p-10 text-center text-sm text-muted-foreground">
                This PPMP has no items to report.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                        Item code
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                        Item name
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                        UOM
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                        Approved qty
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                        Reserved qty
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                        Fulfilled qty
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                        Remaining qty
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                        Unit cost
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                        Approved budget
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                        Reserved budget
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                        Fulfilled budget
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                        Remaining budget
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        Utilization
                      </th>
                      <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-border">
                    {utilization.items.map((item) => (
                      <tr key={item.ppmpItemId} className="hover:bg-muted/30">
                        <td className="whitespace-nowrap px-4 py-3 font-medium">
                          {item.itemCode ?? "—"}
                        </td>
                        <td className="px-4 py-3">{item.itemName ?? "—"}</td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {item.unitOfMeasureCode ?? "—"}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                          {formatQuantity(item.approvedQuantity)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-amber-700 dark:text-amber-400">
                          {formatQuantity(item.reservedQuantity)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                          {formatQuantity(item.fulfilledQuantity)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                          {formatQuantity(item.remainingQuantity)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                          {formatAmount(item.estimatedUnitCost)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                          {formatAmount(item.approvedBudget)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                          {formatAmount(item.reservedBudget)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                          {formatAmount(item.fulfilledBudget)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-medium tabular-nums">
                          {formatAmount(item.remainingBudget)}
                        </td>
                        <td className="min-w-40 px-4 py-3">
                          <UsageBar
                            approved={item.approvedBudget}
                            reserved={item.reservedBudget}
                            fulfilled={item.fulfilledBudget}
                          />
                          <p className="mt-1 text-xs text-muted-foreground">
                            {getUsagePercent(
                              item.reservedBudget + item.fulfilledBudget,
                              item.approvedBudget,
                            ).toFixed(0)}
                            % committed
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <div className="flex justify-end">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                setSelectedItemId(item.ppmpItemId)
                              }
                              aria-label={`View utilization for ${
                                item.itemName ?? "item"
                              }`}
                              title="View item utilization"
                              className="text-muted-foreground"
                            >
                              <Eye className="size-4" aria-hidden="true" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {selectedItemId && ppmpId && (
        <PpmpItemUtilizationDialog
          ppmpId={ppmpId}
          itemId={selectedItemId}
          onClose={() => setSelectedItemId(null)}
        />
      )}
    </section>
  );
}
