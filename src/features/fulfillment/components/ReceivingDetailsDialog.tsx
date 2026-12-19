import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { usePermissions } from "@/features/auth/hooks/use-permissions";
import ReceivingActionForm, { type ReceivingAction } from "@/features/fulfillment/components/ReceivingActionForm";
import ReceivingDocument, { type DocumentSelection } from "@/features/fulfillment/components/ReceivingDocument";
import { useReceivingDelivery } from "@/features/fulfillment/hooks/use-receiving";
import { FULFILLMENT_PERMISSIONS } from "@/features/fulfillment/permissions";
import { discrepancyTypes } from "@/features/fulfillment/types/receiving";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { getApiErrorMessage } from "@/features/planning/shared/utils/errors";
import { formatQuantity } from "@/features/planning/shared/utils/format";
import { REQUISITION_PERMISSIONS } from "@/features/requisitions/permissions";

export default function ReceivingDetailsDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const query = useReceivingDelivery(id);
  const { hasPermission } = usePermissions();
  const [action, setAction] = useState<ReceivingAction | null>(null);
  const [document, setDocument] = useState<DocumentSelection | null>(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const canReceive = hasPermission(FULFILLMENT_PERMISSIONS.receive);
  const canReturn = canReceive && hasPermission(REQUISITION_PERMISSIONS.returnsCreate);
  const details = query.data;
  const itemName = (id: string) => {
    const item = details?.items.find((candidate) => candidate.id === id);
    return item?.itemName ?? item?.inventoryItemId ?? id;
  };

  return (
    <Dialog open disablePointerDismissal={saving} onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
      <DialogContent showCloseButton={!saving} className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{details?.delivery.deliveryNumber ?? "Receiving details"}</DialogTitle>
          <DialogDescription>{details
            ? [details.delivery.requisitionNumber, details.delivery.requestingDepartment, details.issuanceNumber].filter(Boolean).join(" · ")
            : "Review the dispatched delivery and its receiving history."}</DialogDescription>
        </DialogHeader>
        {query.isPending && <p role="status">Loading delivery details…</p>}
        {query.isError && <p role="alert">{getApiErrorMessage(query.error, "Unable to load receiving details.")}</p>}
        {message && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-400">{message}</p>}
        {details && !query.isError && (document ? (
          <ReceivingDocument details={details} selection={document} onBack={() => setDocument(null)} />
        ) : (
          <>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-left text-sm">
                <thead className="bg-muted/60 text-muted-foreground">
                  <tr>
                    {["Item", "Storage location", "Dispatched", "Received", "Remaining", "Returned"].map((label) =>
                      <th scope="col" key={label} className="whitespace-nowrap px-3 py-2 font-medium">{label}</th>,
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {details.items.map((item) => (
                    <tr key={item.id}>
                      <th scope="row" className="px-3 py-2 font-medium">{item.itemName ?? item.inventoryItemId}</th>
                      <td className="px-3 py-2">{item.storageLocationCode ?? "—"}</td>
                      <td className="px-3 py-2">{formatQuantity(item.expectedQuantity)} {item.unitOfMeasure}</td>
                      <td className="px-3 py-2">{formatQuantity(item.receivedQuantity)}</td>
                      <td className="px-3 py-2">{formatQuantity(item.remainingQuantity)}</td>
                      <td className="px-3 py-2">{formatQuantity(item.returnedQuantity)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {action ? (
              <ReceivingActionForm
                key={action.type + ("exception" in action ? action.exception.id : "")}
                details={details} action={action} onSaving={setSaving}
                onCancel={() => setAction(null)}
                onSaved={(success) => { setAction(null); setMessage(success); }}
              />
            ) : canReceive && (
              <div className="flex flex-wrap gap-2">
                <Button disabled={!details.items.some((item) => item.remainingQuantity > 0)}
                  onClick={() => setAction({ type: "receipt" })}>Record receipt</Button>
                <Button variant="outline" onClick={() => setAction({ type: "exception" })}>Report discrepancy</Button>
                {canReturn && <Button variant="outline"
                  disabled={!details.items.some((item) => item.receivedQuantity > item.returnedQuantity)}
                  onClick={() => setAction({ type: "return" })}>Record return</Button>}
              </div>
            )}

            <section className="space-y-2">
              <h3 className="font-semibold">Discrepancies</h3>
              {!details.exceptions.length && <p className="text-sm text-muted-foreground">No discrepancies recorded.</p>}
              {details.exceptions.map((exception) => (
                <article key={exception.id} className="space-y-2 rounded-lg border border-border p-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{discrepancyTypes[exception.type]} · {itemName(exception.deliveryItemId)}</span>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
                      {exception.status === "UnderReview" ? "Under review" : exception.status}
                    </span>
                  </div>
                  <p className="text-muted-foreground">
                    Expected {formatQuantity(exception.expectedQuantity)} · Received {formatQuantity(exception.receivedQuantity)}
                    {" · "}Discrepancy {formatQuantity(exception.discrepancyQuantity)}
                  </p>
                  <p>{exception.description}</p>
                  {exception.resolvedAtUtc && <p>Resolved {formatDateTime(exception.resolvedAtUtc)} · {exception.actionTaken}</p>}
                  {exception.resolutionRemarks && <p>{exception.resolutionRemarks}</p>}
                  {exception.warehouseReturnNumber && <p>Warehouse return {exception.warehouseReturnNumber}</p>}
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" disabled={!!action} onClick={() => setDocument({ type: "exception", id: exception.id })}>
                      Discrepancy report
                    </Button>
                    {canReceive && exception.status === "Open" && (
                      <Button size="sm" disabled={!!action} onClick={() => setAction({ type: "review", exception })}>Review</Button>
                    )}
                    {canReceive && exception.status === "UnderReview" && (
                      <Button size="sm" disabled={!!action} onClick={() => setAction({ type: "resolve", exception })}>Resolve</Button>
                    )}
                  </div>
                </article>
              ))}
            </section>

            <div className="grid gap-4 sm:grid-cols-2">
              <section className="space-y-2">
                <h3 className="font-semibold">Receipt history</h3>
                {!details.receipts.length && <p className="text-sm text-muted-foreground">No receipts recorded.</p>}
                {details.receipts.map((receipt) => (
                  <article key={receipt.id} className="space-y-1.5 rounded-lg border border-border p-3 text-sm">
                    <p className="font-medium">{receipt.receiverName} · {receipt.receiverDepartment}</p>
                    <p className="text-muted-foreground">{formatDateTime(receipt.receivedAtUtc)}</p>
                    {receipt.remarks && <p>{receipt.remarks}</p>}
                    <Button size="sm" variant="outline" disabled={!!action} onClick={() => setDocument({ type: "receipt", id: receipt.id })}>
                      Delivery receipt
                    </Button>
                  </article>
                ))}
              </section>

              <section className="space-y-2">
                <h3 className="font-semibold">Return history</h3>
                {!details.returns.length && <p className="text-sm text-muted-foreground">No returns recorded.</p>}
                {details.returns.map((returned) => (
                  <article key={returned.id} className="space-y-1.5 rounded-lg border border-border p-3 text-sm">
                    <p className="font-medium">{formatQuantity(returned.quantity)} × {itemName(returned.deliveryItemId)}</p>
                    <p>{returned.reason}</p>
                    <p className="text-muted-foreground">{returned.warehouseReturnNumber
                      ? `Restocked through ${returned.warehouseReturnNumber}` : "Physical return recorded"}</p>
                    <Button size="sm" variant="outline" disabled={!!action} onClick={() => setDocument({ type: "return", id: returned.id })}>
                      Return report
                    </Button>
                  </article>
                ))}
              </section>
            </div>
          </>
        ))}
      </DialogContent>
    </Dialog>
  );
}
