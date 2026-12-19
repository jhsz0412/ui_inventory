import type { RequisitionStatus } from "@/features/requisitions/types/requisition";

export const trackingStages = ["Draft", "ApprovalInProgress", "Approved", "Fulfillment", "Issued", "Dispatching",
  "AwaitingReceiving", "Receiving", "Exception", "Completed", "OnHold", "Rejected", "Cancelled"] as const;

export function trackingLabel(value: string) {
  return value.replace(/([a-z])([A-Z])/g, "$1 $2");
}

export type TrackingFilters = {
  search: string; status: string; progress: string;
  sortBy: "latestActivity" | "submittedAt"; descending: boolean; page: number; pageSize: number;
};
export const defaultTrackingFilters: TrackingFilters = {
  search: "", status: "", progress: "", sortBy: "latestActivity", descending: true, page: 1, pageSize: 25,
};

export type RequisitionTrackingItem = {
  id: string; requisitionNumber: string; creatorId: string; creator: string | null;
  departmentId: string; department: string | null; status: RequisitionStatus; approvalStatus: string;
  currentApprovalStep: number | null; submittedAtUtc: string | null; finalApprovedAtUtc: string | null;
  fulfillmentStatus: string | null; approvedQuantity: number; issuedQuantity: number;
  dispatchedQuantity: number; receivedQuantity: number; outstandingQuantity: number;
  deliveryStatus: string; receivingStatus: string; hasOpenException: boolean;
  lastActivityAtUtc: string; lifecycleStage: string;
};
export type RequisitionTrackingResponse = {
  items: RequisitionTrackingItem[]; totalCount: number; page: number; pageSize: number;
};
export type RequisitionTrackingDetail = {
  requisition: RequisitionTrackingItem;
  timeline: { id: string; eventType: string; occurredAtUtc: string; source: string; referenceNumber: string | null }[];
};
