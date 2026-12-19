import { useState } from "react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import { dispatchDelivery, markDeliveryReadyForDispatch, saveDeliveryPreparation } from "@/features/deliveries/api/delivery-api";
import DeliveryActionDialog from "@/features/deliveries/components/DeliveryActionDialog";
import DeliveryPreparationForm from "@/features/deliveries/components/DeliveryPreparationForm";
import DeliveryStatusBadge from "@/features/deliveries/components/DeliveryStatusBadge";
import { useDelivery } from "@/features/deliveries/hooks/use-deliveries";
import { DELIVERY_PERMISSIONS } from "@/features/deliveries/permissions";
import { FULFILLMENT_PERMISSIONS } from "@/features/fulfillment/permissions";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { formatDateOnly, formatQuantity } from "@/features/planning/shared/utils/format";

type Props = { deliveryId: string; onClose: () => void };

export default function DeliveryDetailsDialog({ deliveryId, onClose }: Props) {
  const { hasPermission } = usePermissions();
  const query = useDelivery(deliveryId);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [action, setAction] = useState<"ready" | "dispatch" | null>(null);
  const [message, setMessage] = useState("");
  const delivery = query.data;
  const availability = delivery?.issuanceAvailability;
  const canUpdate = hasPermission(DELIVERY_PERMISSIONS.update);
  const canDispatch = hasPermission(DELIVERY_PERMISSIONS.dispatch);
  const preparing = delivery?.status === 1;
  const validPreparation = Boolean(delivery?.preparedByEmployeeId && delivery.items.length &&
    availability?.status === "Issued" && delivery.items.every((item) =>
      item.quantityPrepared > 0 && availability.items.some((line) =>
        line.inventoryItemId === item.inventoryItemId && line.storageLocationId === item.storageLocationId &&
        line.quantityRemaining >= item.quantityPrepared,
      ),
    ));
  const showForm = editing && delivery && preparing && availability?.status === "Issued";
  const isDispatch = action === "dispatch";

  return (
    <>
      <Dialog open disablePointerDismissal={saving} onOpenChange={(open) => { if (!open && !action && !saving) onClose(); }}>
        <DialogContent showCloseButton={!saving} className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{delivery?.deliveryNumber ?? "Delivery details"}</DialogTitle>
            <DialogDescription>
              {delivery ? `Requisition ${delivery.requisitionNumber ?? delivery.requisitionId}` : "Review delivery preparation and dispatch."}
            </DialogDescription>
          </DialogHeader>
          {query.isPending && <p role="status">Loading delivery…</p>}
          {query.isError && <p role="alert">{getApiErrorMessage(query.error, "Unable to load delivery.")}</p>}
          {message && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">{message}</p>}

          {delivery && !query.isError && (
            <>
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <DeliveryStatusBadge status={delivery.status} />
                <span>{delivery.departmentName ?? "Department unavailable"}</span>
                <span>Issuance {delivery.issuanceNumber ?? delivery.issuanceId ?? "—"}</span>
                {delivery.fulfillmentId && hasPermission(FULFILLMENT_PERMISSIONS.read) && (
                  <Link className="text-primary underline" to={`/fulfillment/${delivery.fulfillmentId}`}>
                    View fulfillment
                  </Link>
                )}
              </div>

              {showForm ? (
                <DeliveryPreparationForm
                  availability={availability}
                  delivery={delivery}
                  onSave={(preparation) => saveDeliveryPreparation(delivery.id, preparation)}
                  onSuccess={() => { setEditing(false); setMessage("Delivery preparation saved."); }}
                  onCancel={() => setEditing(false)}
                  onSavingChange={setSaving}
                />
              ) : (
                <>
                  {!delivery.isFulfillmentLinked && (
                    <p className="rounded-md bg-muted p-3 text-sm">
                      This delivery was created without a formal issuance and is view-only in this workspace.
                    </p>
                  )}
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-muted/60 text-muted-foreground">
                        <tr>
                          {["Item", "Storage location", "Prepared", "Issued", "Unallocated"].map((label) => (
                            <th key={label} scope="col" className="px-3 py-2 font-medium">{label}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {delivery.items.map((item) => {
                          const line = availability?.items.find((candidate) =>
                            candidate.inventoryItemId === item.inventoryItemId &&
                            candidate.storageLocationId === item.storageLocationId,
                          );
                          const reserved = delivery.status === 4 ? 0 : item.quantityPrepared;
                          return (
                            <tr key={item.id}>
                              <td className="px-3 py-2">{line?.itemName ?? item.inventoryItemId}</td>
                              <td className="px-3 py-2">
                                {line?.storageLocationCode ?? item.storageLocationId}
                                {line?.warehouseName && <span className="block text-xs text-muted-foreground">{line.warehouseName}</span>}
                              </td>
                              <td className="px-3 py-2">{formatQuantity(item.quantityPrepared)} {line?.unitOfMeasure}</td>
                              <td className="px-3 py-2">{line ? formatQuantity(line.quantityIssued) : "—"}</td>
                              <td className="px-3 py-2">{line ? formatQuantity(Math.max(0, line.quantityRemaining - reserved)) : "—"}</td>
                            </tr>
                          );
                        })}
                        {delivery.items.length === 0 && (
                          <tr><td className="px-3 py-2 text-muted-foreground" colSpan={5}>No prepared items</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    {[
                      ["Planned dispatch", formatDateOnly(delivery.plannedDispatchDate)],
                      ["Ready for dispatch", delivery.readyForDispatchAtUtc ? formatDateTime(delivery.readyForDispatchAtUtc) : null],
                      ["Dispatched", delivery.dispatchedAtUtc ? formatDateTime(delivery.dispatchedAtUtc) : null],
                      ["Transport method", delivery.transportMethod],
                      ["Vehicle details", delivery.vehicleDetails],
                      ["Driver or responsible employee", delivery.transportContact],
                      ["Preparation remarks", delivery.remarks],
                      ["Dispatch remarks", delivery.dispatchRemarks],
                    ].map(([label, value]) => (
                      <div key={label} className="min-w-0">
                        <dt className="text-muted-foreground">{label}</dt>
                        <dd className="break-words">{value ?? "—"}</dd>
                      </div>
                    ))}
                  </dl>

                  {delivery.isFulfillmentLinked && !validPreparation &&
                    ((preparing && canUpdate) || (delivery.status === 2 && canDispatch)) && (
                      <p role="status" className="text-sm text-muted-foreground">
                        Check the linked issuance and prepared quantities before proceeding.
                      </p>
                    )}

                  <DialogFooter>
                    <Button variant="outline" onClick={onClose}>Close</Button>
                    {delivery.isFulfillmentLinked && preparing && canUpdate && (
                      <>
                        <Button variant="outline" disabled={availability?.status !== "Issued"} onClick={() => setEditing(true)}>
                          Edit preparation
                        </Button>
                        <Button disabled={!validPreparation} onClick={() => setAction("ready")}>
                          Mark ready for dispatch
                        </Button>
                      </>
                    )}
                    {delivery.isFulfillmentLinked && delivery.status === 2 && canDispatch && (
                      <Button disabled={!validPreparation} onClick={() => setAction("dispatch")}>
                        Dispatch delivery
                      </Button>
                    )}
                  </DialogFooter>
                </>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>

      {delivery && action && (
        <DeliveryActionDialog
          title={isDispatch ? "Confirm dispatch" : "Confirm readiness"}
          description={isDispatch
            ? "Dispatch is irreversible in the normal workflow. The linked issuance has already deducted stock."
            : "Confirm that the quantities and preparation details are correct."}
          reference={delivery.deliveryNumber}
          detail={[`${delivery.items.length} prepared lines`, delivery.departmentName, delivery.issuanceNumber,
            delivery.plannedDispatchDate].filter(Boolean).join(" · ")}
          confirmLabel={isDispatch ? "Confirm dispatch" : "Confirm readiness"}
          pendingLabel={isDispatch ? "Dispatching…" : "Marking ready…"}
          successMessage={isDispatch ? "Delivery dispatched." : "Delivery marked ready for dispatch."}
          destructive={isDispatch}
          run={() => isDispatch ? dispatchDelivery(delivery.id) : markDeliveryReadyForDispatch(delivery.id)}
          onClose={() => setAction(null)}
          onSuccess={(success) => { setAction(null); setMessage(success); }}
        />
      )}
    </>
  );
}
