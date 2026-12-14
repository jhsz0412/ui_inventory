import { useState } from "react";
import {
  CheckCircle2,
  Eye,
  LoaderCircle,
  Plus,
  RefreshCw,
  Truck,
} from "lucide-react";

import CreateDeliveryDialog from "@/features/deliveries/components/CreateDeliveryDialog";
import DeliveryDetailsDialog from "@/features/deliveries/components/DeliveryDetailsDialog";
import DeliveryStatusBadge from "@/features/deliveries/components/DeliveryStatusBadge";
import { useDeliveries } from "@/features/deliveries/hooks/use-deliveries";
import { DELIVERY_PERMISSIONS } from "@/features/deliveries/permissions";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { REQUISITION_PERMISSIONS } from "@/features/requisitions/permissions";
import { formatQuantity } from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function DeliveriesPage() {
  const { hasPermission } = usePermissions();
  const canCreate =
    hasPermission(DELIVERY_PERMISSIONS.create) &&
    hasPermission(REQUISITION_PERMISSIONS.read);

  const deliveriesQuery = useDeliveries();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [openDeliveryId, setOpenDeliveryId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  const deliveries = deliveriesQuery.data ?? [];

  function showSuccess(message: string) {
    setSuccessMessage(message);
    window.setTimeout(() => setSuccessMessage(""), 6000);
  }

  const loadErrorMessage = deliveriesQuery.isError
    ? getApiErrorMessage(deliveriesQuery.error, "Unable to load deliveries.")
    : "";

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-primary">OPERATIONS</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight">Deliveries</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Prepare a delivery from an approved requisition, then dispatch it to
            deduct the stock.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canCreate && (
            <Button
              onClick={() => setIsCreateOpen(true)}
              className="h-10 px-4"
            >
              <Plus className="size-4" aria-hidden="true" />
              Prepare delivery
            </Button>
          )}

          <Button
            type="button"
            variant="outline"
            onClick={() => void deliveriesQuery.refetch()}
            disabled={deliveriesQuery.isFetching}
            className="h-10 px-4"
          >
            <RefreshCw
              className={cn(
                "size-4",
                deliveriesQuery.isFetching && "animate-spin",
              )}
              aria-hidden="true"
            />
            {deliveriesQuery.isFetching ? "Refreshing..." : "Refresh"}
          </Button>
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
        <div className="border-b border-border p-4">
          <h2 className="font-semibold">Delivery records</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {deliveriesQuery.isPending
              ? "Loading deliveries..."
              : `${deliveries.length} deliver${
                  deliveries.length === 1 ? "y" : "ies"
                }`}
          </p>
        </div>

        {deliveriesQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading deliveries...
          </div>
        ) : deliveriesQuery.isError ? (
          <div className="p-8 text-center">
            <p className="font-medium">Unable to load deliveries</p>
            <p className="mt-2 text-sm text-muted-foreground">
              {loadErrorMessage}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void deliveriesQuery.refetch()}
              className="mt-4 h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : deliveries.length === 0 ? (
          <div className="flex flex-col items-center p-12 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Truck className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">No deliveries yet</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Prepare a delivery for an approved requisition of your department,
              then mark it ready and dispatch it.
            </p>
            {canCreate && (
              <Button
                onClick={() => setIsCreateOpen(true)}
                className="mt-4 h-10 px-4"
              >
                <Plus className="size-4" aria-hidden="true" />
                Prepare delivery
              </Button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Delivery no.
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Requisition
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Items
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Quantity prepared
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Created
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                    Dispatched
                  </th>
                  <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-border">
                {deliveries.map((delivery) => {
                  const totalPrepared = delivery.items.reduce(
                    (total, item) => total + item.quantityPrepared,
                    0,
                  );

                  return (
                    <tr key={delivery.id} className="hover:bg-muted/30">
                      <td className="whitespace-nowrap px-4 py-3 font-medium">
                        {delivery.deliveryNumber}
                      </td>
                      <td
                        className="whitespace-nowrap px-4 py-3 font-mono text-xs text-muted-foreground"
                        title={delivery.requisitionId}
                      >
                        {delivery.requisitionId.slice(0, 8)}…
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <DeliveryStatusBadge status={delivery.status} />
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                        {delivery.items.length}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">
                        {formatQuantity(totalPrepared)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {formatDateTime(delivery.createdAtUtc)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                        {delivery.dispatchedAtUtc
                          ? formatDateTime(delivery.dispatchedAtUtc)
                          : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <div className="flex justify-end">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setOpenDeliveryId(delivery.id)}
                            aria-label={`View delivery ${delivery.deliveryNumber}`}
                            title="View delivery"
                            className="text-muted-foreground"
                          >
                            <Eye className="size-4" aria-hidden="true" />
                          </Button>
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
        <CreateDeliveryDialog
          onClose={() => setIsCreateOpen(false)}
          onSuccess={(message) => {
            setIsCreateOpen(false);
            showSuccess(message);
          }}
        />
      )}

      {openDeliveryId && (
        <DeliveryDetailsDialog
          deliveryId={openDeliveryId}
          onClose={() => setOpenDeliveryId(null)}
          onChanged={() => {
            void deliveriesQuery.refetch();
          }}
        />
      )}
    </section>
  );
}
