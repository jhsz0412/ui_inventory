import { useState } from "react";
import { ClipboardList, PackageCheck, RefreshCw, Truck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import ForbiddenState from "@/features/auth/components/ForbiddenState";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import CreateDeliveryDialog from "@/features/deliveries/components/CreateDeliveryDialog";
import DeliveryDetailsDialog from "@/features/deliveries/components/DeliveryDetailsDialog";
import DeliveryStatusBadge from "@/features/deliveries/components/DeliveryStatusBadge";
import { useDeliveries, useDeliveryOperationalAccess } from "@/features/deliveries/hooks/use-deliveries";
import { DELIVERY_PERMISSIONS } from "@/features/deliveries/permissions";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { formatDateOnly } from "@/features/planning/shared/utils/format";
import { ApiError } from "@/services/api-error";

const statuses = [
  { value: 1, label: "Preparing", icon: ClipboardList },
  { value: 2, label: "Ready for dispatch", icon: PackageCheck },
  { value: 3, label: "Dispatched", icon: Truck },
] as const;

export default function DeliveriesPage() {
  const access = useDeliveryOperationalAccess();

  if (access.isFetching || access.isPending) return <p role="status">Checking delivery access…</p>;
  if (access.error instanceof ApiError && access.error.status === 403) {
    return <ForbiddenState description="Delivery Dispatch is available to the designated Processing Department and users with authorized global access." />;
  }
  if (access.isError) {
    return (
      <div className="space-y-3">
        <p role="alert">{getApiErrorMessage(access.error, "Unable to verify access to Delivery Dispatch.")}</p>
        <Button variant="outline" onClick={() => void access.refetch()}>Try again</Button>
      </div>
    );
  }

  return <DeliveryWorkspace />;
}

function DeliveryWorkspace() {
  const { hasPermission } = usePermissions();
  const deliveriesQuery = useDeliveries();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [openDeliveryId, setOpenDeliveryId] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const deliveries = deliveriesQuery.data ?? [];
  const term = search.trim().toLowerCase();
  const filtered = deliveries.filter((delivery) =>
    (!status || String(delivery.status) === status) && (!term ||
      [delivery.deliveryNumber, delivery.requisitionNumber, delivery.departmentName, delivery.issuanceNumber]
        .some((value) => value?.toLowerCase().includes(term))),
  );

  return (
    <section className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Delivery Dispatch</h1>
          <p className="mt-1 text-sm text-muted-foreground">Prepare deliveries from issued stock and record dispatch.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={deliveriesQuery.isFetching} onClick={() => void deliveriesQuery.refetch()}>
            <RefreshCw className="size-4" aria-hidden="true" /> Refresh
          </Button>
          {hasPermission(DELIVERY_PERMISSIONS.create) && (
            <Button onClick={() => setCreateOpen(true)}>Prepare delivery</Button>
          )}
        </div>
      </header>

      {message && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">{message}</p>}

      <div className="grid gap-3 sm:grid-cols-3">
        {statuses.map(({ value, label, icon: Icon }) => (
          <Card key={value} className="gap-0 px-5 py-4">
            <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
              <span>{label}</span><Icon className="size-4" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums">
              {deliveriesQuery.isSuccess ? deliveries.filter((delivery) => delivery.status === value).length : "—"}
            </p>
          </Card>
        ))}
      </div>

      <Card className="gap-0 py-0">
        <div className="flex flex-wrap gap-3 border-b border-border p-4">
          <Input
            type="search"
            aria-label="Search deliveries"
            placeholder="Search delivery, requisition, department or issuance"
            className="min-w-56 flex-1"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <select
            aria-label="Filter by delivery status"
            className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">All statuses</option>
            {statuses.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
            <option value="4">Cancelled</option>
          </select>
        </div>

        {deliveriesQuery.isPending ? (
          <p role="status" className="p-6 text-sm text-muted-foreground">Loading deliveries…</p>
        ) : deliveriesQuery.isError ? (
          <p role="alert" className="p-6 text-sm text-destructive">
            {getApiErrorMessage(deliveriesQuery.error, "Unable to load deliveries.")}
          </p>
        ) : !filtered.length ? (
          <p className="p-6 text-sm text-muted-foreground">
            {deliveries.length ? "No deliveries match these filters." : "No deliveries to show."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/60 text-muted-foreground">
                <tr>
                  {["Delivery", "Requisition", "Requesting department", "Issuance", "Lines",
                    "Status", "Planned dispatch", "Actual dispatch", "Actions"].map((label) => (
                    <th key={label} scope="col" className="whitespace-nowrap px-4 py-3 font-medium">{label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((delivery) => (
                  <tr key={delivery.id} className="hover:bg-muted/30">
                    <td className="whitespace-nowrap px-4 py-3 font-medium">{delivery.deliveryNumber}</td>
                    <td className="whitespace-nowrap px-4 py-3">{delivery.requisitionNumber ?? delivery.requisitionId}</td>
                    <td className="px-4 py-3">{delivery.departmentName ?? "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3">{delivery.issuanceNumber ?? delivery.issuanceId ?? "—"}</td>
                    <td className="px-4 py-3 tabular-nums">{delivery.items.length}</td>
                    <td className="px-4 py-3"><DeliveryStatusBadge status={delivery.status} /></td>
                    <td className="whitespace-nowrap px-4 py-3">{formatDateOnly(delivery.plannedDispatchDate)}</td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {delivery.dispatchedAtUtc ? formatDateTime(delivery.dispatchedAtUtc) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <Button size="sm" variant="outline" aria-label={`Open ${delivery.deliveryNumber}`}
                        onClick={() => setOpenDeliveryId(delivery.id)}>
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

      {createOpen && (
        <CreateDeliveryDialog onClose={() => setCreateOpen(false)} onSuccess={(delivery) => {
          setCreateOpen(false);
          setMessage(`Delivery ${delivery.deliveryNumber} prepared.`);
          setOpenDeliveryId(delivery.id);
        }} />
      )}
      {openDeliveryId && (
        <DeliveryDetailsDialog key={openDeliveryId} deliveryId={openDeliveryId}
          onClose={() => setOpenDeliveryId(null)} />
      )}
    </section>
  );
}
