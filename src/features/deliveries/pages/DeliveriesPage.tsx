import { useEffect, useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
  LoaderCircle,
  PackageCheck,
  RefreshCw,
  Search,
  Truck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import ForbiddenState from "@/features/auth/components/ForbiddenState";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import CreateDeliveryDialog from "@/features/deliveries/components/CreateDeliveryDialog";
import DeliveryDetailsDialog from "@/features/deliveries/components/DeliveryDetailsDialog";
import DeliveryStatusBadge from "@/features/deliveries/components/DeliveryStatusBadge";
import {
  useDeliveries,
  useDeliveryOperationalAccess,
  useEligibleIssuances,
} from "@/features/deliveries/hooks/use-deliveries";
import { DELIVERY_PERMISSIONS } from "@/features/deliveries/permissions";
import type { DeliveryIssuanceOption } from "@/features/deliveries/types/delivery";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { formatDateOnly } from "@/features/planning/shared/utils/format";
import { ApiError } from "@/services/api-error";
import { cn } from "@/lib/utils";

const statuses = [
  {
    value: 1,
    label: "Preparing",
    icon: ClipboardList,
    iconClassName: "bg-muted text-muted-foreground",
    valueClassName: "text-foreground",
  },
  {
    value: 2,
    label: "Ready for dispatch",
    icon: PackageCheck,
    iconClassName: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
    valueClassName: "text-amber-700 dark:text-amber-400",
  },
  {
    value: 3,
    label: "Dispatched",
    icon: Truck,
    iconClassName: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
    valueClassName: "text-emerald-700 dark:text-emerald-400",
  },
] as const;

const filterSelectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto";

export default function DeliveriesPage() {
  const access = useDeliveryOperationalAccess();

  if (access.isFetching || access.isPending) {
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card p-12 text-sm text-muted-foreground"
      >
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        Checking delivery access…
      </div>
    );
  }
  if (access.error instanceof ApiError && access.error.status === 403) {
    return (
      <ForbiddenState description="Delivery Dispatch is for the Processing Department and system administrators with delivery access." />
    );
  }
  if (access.isError) {
    return (
      <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-6">
        <p role="alert" className="text-sm text-destructive">
          {getApiErrorMessage(
            access.error,
            "Unable to verify access to Delivery Dispatch.",
          )}
        </p>
        <Button variant="outline" onClick={() => void access.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  return <DeliveryWorkspace />;
}

function DeliveryWorkspace() {
  const { hasPermission } = usePermissions();
  const canPrepare = hasPermission(DELIVERY_PERMISSIONS.create);
  const deliveriesQuery = useDeliveries();
  const issuancesQuery = useEligibleIssuances(canPrepare);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [selectedIssuance, setSelectedIssuance] =
    useState<DeliveryIssuanceOption | null>(null);
  const [openDeliveryId, setOpenDeliveryId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const deliveries = deliveriesQuery.data ?? [];
  const issuances = issuancesQuery.data ?? [];
  const term = search.trim().toLowerCase();
  const filtered = deliveries.filter(
    (delivery) =>
      (!status || String(delivery.status) === status) &&
      (!term ||
        [
          delivery.deliveryNumber,
          delivery.requisitionNumber,
          delivery.departmentName,
          delivery.issuanceNumber,
        ].some((value) => value?.toLowerCase().includes(term))),
  );
  const hasFilters = search.trim() !== "" || status !== "";

  useEffect(() => {
    if (!message) return;

    const timeoutId = window.setTimeout(() => setMessage(""), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [message]);

  function refresh() {
    void deliveriesQuery.refetch();
    if (canPrepare) void issuancesQuery.refetch();
  }

  function clearFilters() {
    setSearch("");
    setStatus("");
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">OPERATIONS</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">
            Delivery Dispatch
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Prepare deliveries from issued stock and record dispatch.
          </p>
        </div>
        <Button
          variant="outline"
          className="h-10 gap-2 px-4"
          disabled={
            deliveriesQuery.isFetching || (canPrepare && issuancesQuery.isFetching)
          }
          onClick={refresh}
        >
          <RefreshCw
            className={cn(
              "size-4",
              (deliveriesQuery.isFetching ||
                (canPrepare && issuancesQuery.isFetching)) &&
                "animate-spin",
            )}
            aria-hidden="true"
          />
          Refresh
        </Button>
      </header>

      {message && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{message}</span>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {statuses.map(({ value, label, icon: Icon, iconClassName, valueClassName }) => (
          <Card key={value} className="gap-0 px-4 py-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  {label}
                </p>
                <p
                  className={cn(
                    "mt-1 text-2xl font-semibold tabular-nums tracking-tight",
                    valueClassName,
                  )}
                >
                  {deliveriesQuery.isSuccess
                    ? deliveries.filter((delivery) => delivery.status === value)
                        .length
                    : "—"}
                </p>
              </div>
              <span
                className={cn(
                  "flex size-10 items-center justify-center rounded-lg",
                  iconClassName,
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
              </span>
            </div>
          </Card>
        ))}
      </div>

      {canPrepare && (
        <Card className="gap-0 py-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-4">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <PackageCheck className="size-4" aria-hidden="true" />
              </span>
              <div>
                <h2
                  id="deliverable-issuances-heading"
                  className="font-semibold"
                >
                  Ready to deliver
                </h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  Issued quantities waiting to be added to a delivery.
                </p>
              </div>
            </div>
            {issuancesQuery.isSuccess && issuances.length > 0 && (
              <span className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                {issuances.length} issuance
                {issuances.length === 1 ? "" : "s"}
              </span>
            )}
          </div>
          {issuancesQuery.isPending ? (
            <div
              role="status"
              className="flex items-center justify-center gap-2 p-8 text-sm text-muted-foreground"
            >
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              Loading issuances…
            </div>
          ) : issuancesQuery.isError ? (
            <p role="alert" className="p-4 text-sm text-destructive">
              {getApiErrorMessage(
                issuancesQuery.error,
                "Unable to load issuances ready for delivery.",
              )}
            </p>
          ) : !issuances.length ? (
            <p className="p-6 text-sm text-muted-foreground">
              No issued quantities are waiting to be added to a delivery.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table
                aria-labelledby="deliverable-issuances-heading"
                className="w-full text-left text-sm"
              >
                <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    {["Issuance", "Requisition", "Requesting department", "Actions"].map(
                      (label) => (
                        <th
                          key={label}
                          scope="col"
                          className="whitespace-nowrap px-4 py-3 font-medium"
                        >
                          {label}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {issuances.map((issuance) => (
                    <tr key={issuance.issuanceId} className="hover:bg-muted/30">
                      <th
                        scope="row"
                        className="whitespace-nowrap px-4 py-3 text-left font-normal"
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Truck className="size-4" aria-hidden="true" />
                          </span>
                          <span className="font-medium">
                            {issuance.issuanceNumber}
                          </span>
                        </div>
                      </th>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {issuance.requisitionNumber ?? issuance.requisitionId}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {issuance.departmentName ?? "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Button
                          size="sm"
                          aria-label={`Prepare delivery for ${issuance.issuanceNumber}`}
                          onClick={() => setSelectedIssuance(issuance)}
                        >
                          Prepare delivery
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      <Card className="gap-0 py-0">
        <div className="space-y-3 border-b border-border p-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ClipboardList className="size-4" aria-hidden="true" />
              </span>
              <div>
                <h2 id="deliveries-heading" className="font-semibold">
                  Deliveries
                </h2>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {deliveriesQuery.isPending
                    ? "Loading deliveries…"
                    : `${filtered.length} of ${deliveries.length} deliveries`}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
              <div className="relative sm:w-80">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  aria-label="Search deliveries"
                  placeholder="Search delivery, requisition, department or issuance"
                  className="h-10 pl-9"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
              </div>
              <select
                aria-label="Filter by delivery status"
                className={filterSelectClassName}
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              >
                <option value="">All statuses</option>
                {statuses.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
                <option value="4">Cancelled</option>
              </select>
              {hasFilters && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={clearFilters}
                  className="h-9 self-start px-3 text-muted-foreground"
                >
                  Clear filters
                </Button>
              )}
            </div>
          </div>
        </div>

        {deliveriesQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading deliveries…
          </div>
        ) : deliveriesQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load deliveries</p>
            <p role="alert" className="mt-2 text-sm text-muted-foreground">
              {getApiErrorMessage(
                deliveriesQuery.error,
                "Unable to load deliveries.",
              )}
            </p>
            <Button
              variant="outline"
              className="mt-4 h-10 px-4"
              onClick={() => void deliveriesQuery.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : !filtered.length ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Truck className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">
              {deliveries.length
                ? "No deliveries match these filters."
                : "No deliveries to show."}
            </p>
            {deliveries.length > 0 && (
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Try adjusting your search or delivery status filter.
              </p>
            )}
            {hasFilters && (
              <Button
                type="button"
                variant="outline"
                onClick={clearFilters}
                className="mt-4 h-10 px-4"
              >
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table
              aria-labelledby="deliveries-heading"
              className="w-full text-left text-sm"
            >
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  {[
                    "Delivery",
                    "Requisition",
                    "Requesting department",
                    "Issuance",
                    "Lines",
                    "Status",
                    "Planned dispatch",
                    "Actual dispatch",
                    "Actions",
                  ].map((label) => (
                    <th
                      key={label}
                      scope="col"
                      className={cn(
                        "whitespace-nowrap px-4 py-3 font-medium",
                        (label === "Lines" || label === "Actions") &&
                          "text-right",
                      )}
                    >
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((delivery) => (
                  <tr key={delivery.id} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3">
                      <div className="flex min-w-40 items-center gap-3">
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <Truck className="size-4" aria-hidden="true" />
                        </span>
                        <span className="font-medium">
                          {delivery.deliveryNumber}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {delivery.requisitionNumber ?? delivery.requisitionId}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {delivery.departmentName ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {delivery.issuanceNumber ?? delivery.issuanceId ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {delivery.items.length}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <DeliveryStatusBadge status={delivery.status} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {formatDateOnly(delivery.plannedDispatchDate)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {delivery.dispatchedAtUtc
                        ? formatDateTime(delivery.dispatchedAtUtc)
                        : "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Open ${delivery.deliveryNumber}`}
                        onClick={() => setOpenDeliveryId(delivery.id)}
                      >
                        Open details
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {selectedIssuance && (
        <CreateDeliveryDialog
          key={selectedIssuance.issuanceId}
          issuance={selectedIssuance}
          onClose={() => setSelectedIssuance(null)}
          onSuccess={(delivery) => {
            setSelectedIssuance(null);
            setMessage(`Delivery ${delivery.deliveryNumber} prepared.`);
            setOpenDeliveryId(delivery.id);
          }}
        />
      )}
      {openDeliveryId && (
        <DeliveryDetailsDialog
          key={openDeliveryId}
          deliveryId={openDeliveryId}
          onClose={() => setOpenDeliveryId(null)}
        />
      )}
    </section>
  );
}
