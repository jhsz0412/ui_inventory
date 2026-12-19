import { Button } from "@/components/ui/button";
import { discrepancyTypes, type ReceivingDeliveryDetails } from "@/features/fulfillment/types/receiving";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { formatQuantity } from "@/features/planning/shared/utils/format";

export type DocumentSelection = { type: "receipt" | "exception" | "return"; id: string };

export default function ReceivingDocument({ details, selection, onBack }: {
  details: ReceivingDeliveryDetails;
  selection: DocumentSelection;
  onBack: () => void;
}) {
  const { delivery } = details;
  const itemLabel = (id: string) => {
    const item = details.items.find((candidate) => candidate.id === id);
    return [item?.itemName ?? item?.inventoryItemId ?? id, item?.storageLocationCode].filter(Boolean).join(" · ");
  };
  const receipt = selection.type === "receipt" ? details.receipts.find((entry) => entry.id === selection.id) : undefined;
  const exception = selection.type === "exception" ? details.exceptions.find((entry) => entry.id === selection.id) : undefined;
  const returned = selection.type === "return" ? details.returns.find((entry) => entry.id === selection.id) : undefined;
  const title = receipt ? "Delivery receipt" : exception ? "Discrepancy report" : "Return report";

  if (!receipt && !exception && !returned) return <p role="alert">This document is unavailable.</p>;

  const rows = receipt ? [
    ["Actual receiver", receipt.receiverName], ["Receiver department", receipt.receiverDepartment],
    ["Recorded by", receipt.recordedByEmployeeId], ["Received", formatDateTime(receipt.receivedAtUtc)],
    ["Receiving remarks", receipt.remarks],
    ...receipt.items.map((item) => [itemLabel(item.deliveryItemId), formatQuantity(item.quantityReceived)]),
  ] : exception ? [
    ["Item", itemLabel(exception.deliveryItemId)], ["Discrepancy type", discrepancyTypes[exception.type]],
    ["Status", exception.status === "UnderReview" ? "Under review" : exception.status],
    ["Expected quantity", formatQuantity(exception.expectedQuantity)], ["Received quantity", formatQuantity(exception.receivedQuantity)],
    ["Discrepancy quantity", formatQuantity(exception.discrepancyQuantity)], ["Description", exception.description],
    ["Recorded by", exception.recordedByEmployeeId], ["Recorded", formatDateTime(exception.recordedAtUtc)],
    ["Reviewed by", exception.reviewedByEmployeeId],
    ["Reviewed", exception.reviewedAtUtc && formatDateTime(exception.reviewedAtUtc)],
    ["Resolved by", exception.resolvedByEmployeeId], ["Resolved", exception.resolvedAtUtc && formatDateTime(exception.resolvedAtUtc)],
    ["Action taken", exception.actionTaken], ["Resolution remarks", exception.resolutionRemarks],
    ["Related return", exception.warehouseReturnNumber ?? exception.relatedReturnId],
  ] : returned ? [
    ["Item", itemLabel(returned.deliveryItemId)], ["Returned quantity", formatQuantity(returned.quantity)],
    ["Return reason", returned.reason], ["Processed by", returned.processedByEmployeeId],
    ["Returned", formatDateTime(returned.returnedAtUtc)], ["Storage location", returned.storageLocationLabel],
    ["Warehouse stock return", returned.warehouseReturnNumber ?? "Physical return only"],
  ] : [];

  return (
    <>
      <style>{`@media print {
        body * { visibility: hidden !important; }
        [data-receiving-document], [data-receiving-document] * { visibility: visible !important; }
        body { overflow: visible !important; }
        [data-receiving-document] { position: absolute; inset: 0 auto auto 0; width: 100%; background: white; color: black; }
        [role=dialog] { position: static !important; overflow: visible !important; max-height: none !important; translate: none !important; transform: none !important; }
      }`}</style>
      <article data-receiving-document className="space-y-4 rounded-lg border border-border p-5">
        <h3 className="text-lg font-semibold">{title}</h3>
        <dl className="space-y-2 text-sm">
          {[
            ["Document reference", selection.id], ["Delivery", delivery.deliveryNumber],
            ["Requisition", delivery.requisitionNumber], ["Requesting department", delivery.requestingDepartment],
            ["Formal issuance", details.issuanceNumber], ...rows,
          ].filter(([, value]) => value != null && value !== "").map(([label, value], index) => (
            <div key={`${label}-${index}`} className="grid grid-cols-[minmax(7rem,auto)_1fr] gap-3 border-b border-border pb-1">
              <dt className="font-medium">{label}</dt><dd className="break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </article>
      <div className="flex justify-end gap-2 print:hidden">
        <Button variant="outline" onClick={onBack}>Back to receiving details</Button>
        <Button onClick={() => window.print()}>Print document</Button>
      </div>
    </>
  );
}
