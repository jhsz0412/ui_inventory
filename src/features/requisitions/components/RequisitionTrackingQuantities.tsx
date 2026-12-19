import type { RequisitionTrackingItem } from "@/features/requisitions/types/requisition-tracking";

const quantities = [
  ["approvedQuantity", "Approved"], ["issuedQuantity", "Issued"], ["dispatchedQuantity", "Dispatched"],
  ["receivedQuantity", "Received"], ["outstandingQuantity", "Outstanding"],
] as const;

export default function RequisitionTrackingQuantities({ row }: { row: RequisitionTrackingItem }) {
  return <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs tabular-nums">
    {quantities.map(([key, label]) => <div key={key} className="flex justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt><dd>{row[key].toLocaleString(undefined, { maximumFractionDigits: 4 })}</dd>
    </div>)}
  </dl>;
}
