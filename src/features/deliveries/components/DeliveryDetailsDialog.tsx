import { useState } from "react";
import {
  CheckCircle2,
  LoaderCircle,
  Send,
  Truck,
  XCircle,
} from "lucide-react";

import DeliveryActionDialog from "@/features/deliveries/components/DeliveryActionDialog";
import DeliveryStatusBadge from "@/features/deliveries/components/DeliveryStatusBadge";
import {
  cancelDelivery,
  dispatchDelivery,
  markDeliveryReadyForDispatch,
} from "@/features/deliveries/api/delivery-api";
import { useDelivery } from "@/features/deliveries/hooks/use-deliveries";
import { useDeliveryLookups } from "@/features/deliveries/hooks/use-delivery-lookups";
import { DELIVERY_PERMISSIONS } from "@/features/deliveries/permissions";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { formatQuantity } from "@/features/planning/shared/utils/format";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type DeliveryDetailsDialogProps = {
  deliveryId: string;
  onClose: () => void;
  onChanged: () => void;
};

/**
 * Delivery document and its supported actions.
 *
 * The backend allows: mark ready for dispatch while Preparing, dispatch while
 * ReadyForDispatch (which deducts stock and fulfils the requisition), and cancel
 * while not dispatched. There is no separate fulfillment endpoint in the UI: the
 * dispatch workflow performs it.
 */
export default function DeliveryDetailsDialog({
  deliveryId,
  onClose,
  onChanged,
}: DeliveryDetailsDialogProps) {
  const { hasPermission } = usePermissions();
  const { user } = useAuth();
  const lookups = useDeliveryLookups();
  const deliveryQuery = useDelivery(deliveryId);

  const [action, setAction] = useState<"ready" | "dispatch" | "cancel" | null>(
    null,
  );
  const [successMessage, setSuccessMessage] = useState("");

  const delivery = deliveryQuery.data;
  const canMarkReady = hasPermission(DELIVERY_PERMISSIONS.update);
  const canDispatch = hasPermission(DELIVERY_PERMISSIONS.dispatch);
  const canCancel = hasPermission(DELIVERY_PERMISSIONS.cancel);

  const isPreparing = delivery?.status === 1;
  const isReadyForDispatch = delivery?.status === 2;
  const employeeId = user?.employeeId ?? "";

  if (deliveryQuery.isPending) {
    return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delivery</DialogTitle>
            <DialogDescription>Loading delivery...</DialogDescription>
          </DialogHeader>
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading delivery...
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  if (deliveryQuery.isError || !delivery) {
    const notFound =
      deliveryQuery.error instanceof ApiError &&
      deliveryQuery.error.status === 404;

    return (
      <Dialog open onOpenChange={(open) => !open && onClose()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delivery</DialogTitle>
            <DialogDescription>
              {notFound
                ? "This delivery was not found or is not visible to you."
                : "The delivery could not be loaded."}
            </DialogDescription>
          </DialogHeader>
          {!notFound && (
            <p className="text-sm text-destructive">
              {getApiErrorMessage(
                deliveryQuery.error,
                "An unexpected error occurred.",
              )}
            </p>
          )}
          <DialogFooter>
            <Button type="button" onClick={onClose} className="h-10 px-4">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open && action === null) onClose();
        }}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{delivery.deliveryNumber}</DialogTitle>
            <DialogDescription>
              Created {formatDateTime(delivery.createdAtUtc)} ·{" "}
              {delivery.items.length} item
              {delivery.items.length === 1 ? "" : "s"}
            </DialogDescription>
          </DialogHeader>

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

          <div className="grid gap-3 rounded-lg border border-border p-4 text-sm sm:grid-cols-2">
            <div>
              <p className="text-xs text-muted-foreground">Status</p>
              <div className="mt-1">
                <DeliveryStatusBadge status={delivery.status} />
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Requisition ID</p>
              <p className="mt-1 font-mono text-xs">{delivery.requisitionId}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Prepared at</p>
              <p className="font-medium">
                {formatDateTime(delivery.createdAtUtc)}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">
                Ready for dispatch at
              </p>
              <p className="font-medium">
                {delivery.readyForDispatchAtUtc
                  ? formatDateTime(delivery.readyForDispatchAtUtc)
                  : "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Dispatched at</p>
              <p className="font-medium">
                {delivery.dispatchedAtUtc
                  ? formatDateTime(delivery.dispatchedAtUtc)
                  : "—"}
              </p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Dispatched by</p>
              <p className="font-mono text-xs">
                {delivery.dispatchedByEmployeeId ?? "—"}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Item
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Storage location
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Quantity prepared
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {delivery.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3">
                      {lookups.itemLabel(item.inventoryItemId)}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {lookups.locationLabel(item.storageLocationId)}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      {formatQuantity(item.quantityPrepared)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {delivery.remarks && (
            <p className="text-sm text-muted-foreground">{delivery.remarks}</p>
          )}

          <DialogFooter>
            {isPreparing && canMarkReady && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setAction("ready")}
                className="h-10 px-4"
              >
                <Truck className="size-4" aria-hidden="true" />
                Mark ready for dispatch
              </Button>
            )}

            {isReadyForDispatch && canDispatch && (
              <Button
                type="button"
                onClick={() => setAction("dispatch")}
                disabled={!employeeId}
                className="h-10 px-4"
              >
                <Send className="size-4" aria-hidden="true" />
                Dispatch
              </Button>
            )}

            {(isPreparing || isReadyForDispatch) && canCancel && (
              <Button
                type="button"
                variant="destructive"
                onClick={() => setAction("cancel")}
                className="h-10 px-4"
              >
                <XCircle className="size-4" aria-hidden="true" />
                Cancel delivery
              </Button>
            )}

            <Button type="button" onClick={onClose} className="h-10 px-4">
              Close
            </Button>
          </DialogFooter>

          {isReadyForDispatch && canDispatch && !employeeId && (
            <p className="text-xs text-muted-foreground">
              Dispatching needs an authenticated user linked to an employee
              record.
            </p>
          )}
        </DialogContent>
      </Dialog>

      {action === "ready" && (
        <DeliveryActionDialog
          title="Mark delivery ready for dispatch?"
          description="Only a delivery being prepared can be marked ready. The backend then accepts a dispatch."
          reference={delivery.deliveryNumber}
          confirmLabel="Mark ready"
          pendingLabel="Saving..."
          successMessage={`Delivery ${delivery.deliveryNumber} is ready for dispatch.`}
          run={() => markDeliveryReadyForDispatch(delivery.id)}
          onClose={() => setAction(null)}
          onSuccess={(message) => {
            setAction(null);
            setSuccessMessage(message);
            onChanged();
          }}
        />
      )}

      {action === "dispatch" && (
        <DeliveryActionDialog
          title="Dispatch this delivery?"
          description="Dispatching deducts the prepared quantities from their storage locations and marks the requisition fulfilled. This cannot be undone."
          reference={delivery.deliveryNumber}
          detail={`Dispatching employee: ${employeeId}`}
          confirmLabel="Dispatch delivery"
          pendingLabel="Dispatching..."
          successMessage={`Delivery ${delivery.deliveryNumber} dispatched. Stock was issued and the requisition was updated.`}
          invalidateStock
          run={() => dispatchDelivery(delivery.id, employeeId)}
          onClose={() => setAction(null)}
          onSuccess={(message) => {
            setAction(null);
            setSuccessMessage(message);
            onChanged();
          }}
        />
      )}

      {action === "cancel" && (
        <DeliveryActionDialog
          title="Cancel this delivery?"
          description="A cancelled delivery cannot be dispatched. The delivery record stays in the history."
          reference={delivery.deliveryNumber}
          confirmLabel="Cancel delivery"
          pendingLabel="Cancelling..."
          successMessage={`Delivery ${delivery.deliveryNumber} cancelled.`}
          destructive
          showRemarks
          run={(remarks) => cancelDelivery(delivery.id, remarks)}
          onClose={() => setAction(null)}
          onSuccess={(message) => {
            setAction(null);
            setSuccessMessage(message);
            onChanged();
          }}
        />
      )}
    </>
  );
}
