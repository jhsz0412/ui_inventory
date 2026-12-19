/**
 * Mirrors the Fulfillment.Application DTOs. Backend status and event names are
 * strings, so the UI always shows the actual backend status.
 */
export type FulfillmentQueueItem = {
  requisitionId: string;
  requisitionNumber: string;
  requestingDepartmentId: string;
  requestingDepartmentCode: string | null;
  requestingDepartmentName: string | null;
  requestedByEmployeeId: string;
  requestedByEmployeeName: string | null;
  requestedAtUtc: string;
  finalApprovedAtUtc: string;
  itemCount: number;
  fulfillmentStatus: string;
  fulfillmentId: string | null;
  acceptedByEmployeeId: string | null;
  acceptedByEmployeeName: string | null;
  acceptedAtUtc: string | null;
  processingEmployeeId: string | null;
  processingEmployeeName: string | null;
  itemsPrepared: number;
  itemsFullyPrepared: number;
  totalPreparedQuantity: number;
  totalApprovedQuantity: number;
};

export type FulfillmentApproval = {
  isCompleted: boolean;
  isRejected: boolean;
  completedAtUtc: string | null;
  steps: {
    sequenceOrder: number;
    approverEmployeeId: string;
    approverEmployeeName: string | null;
    status: string;
    actedAtUtc: string | null;
    comments: string | null;
  }[];
};

export type FulfillmentItem = {
  fulfillmentItemId: string;
  requisitionItemId: string;
  inventoryItemId: string;
  stockNumber: string | null;
  itemName: string | null;
  unitOfMeasure: string | null;
  approvedQuantity: number;
  allocatedQuantity: number;
  preparedQuantity: number;
  packedQuantity: number;
  issuedQuantity: number;
  receivedQuantity: number;
  outstandingQuantity: number;
  remainingToAllocateQuantity: number;
  remainingToPrepareQuantity: number;
  remainingToPackQuantity: number;
  preparedNotIssuedQuantity: number;
  packedNotIssuedQuantity: number;
  outstandingToReceiveQuantity: number;
  availableQuantity: number;
  warehouseId: string | null;
  warehouseCode: string | null;
  warehouseName: string | null;
  storageLocationId: string | null;
  storageLocationCode: string | null;
  storageLocationName: string | null;
};

export type FulfillmentPickingRecord = {
  pickingRecordId: string;
  requisitionItemId: string;
  inventoryItemId: string;
  stockNumber: string | null;
  itemName: string | null;
  unitOfMeasure: string | null;
  warehouseId: string;
  warehouseCode: string | null;
  warehouseName: string | null;
  storageLocationId: string;
  storageLocationCode: string | null;
  storageLocationName: string | null;
  quantityPicked: number;
  pickedByEmployeeId: string;
  pickedByEmployeeName: string | null;
  remarks: string | null;
  pickedAtUtc: string;
};

export type FulfillmentPackageItem = {
  packageItemId: string;
  requisitionItemId: string;
  inventoryItemId: string;
  stockNumber: string | null;
  itemName: string | null;
  unitOfMeasure: string | null;
  quantityPacked: number;
};

export type FulfillmentPackage = {
  packageId: string;
  packageNumber: string;
  packedByEmployeeId: string;
  packedByEmployeeName: string | null;
  remarks: string | null;
  packedAtUtc: string;
  items: FulfillmentPackageItem[];
};

export type FulfillmentEvent = {
  id: string;
  eventType: string;
  employeeId: string;
  employeeName: string | null;
  departmentId: string | null;
  requisitionItemId: string | null;
  inventoryItemId: string | null;
  previousQuantity: number | null;
  newQuantity: number | null;
  referenceNumber: string | null;
  remarks: string | null;
  occurredAtUtc: string;
};

export type FulfillmentIssuanceHistory = {
  issuanceId: string;
  issuanceNumber: string;
  issuedAtUtc: string;
  status: string;
  remarks: string | null;
  lines: {
    requisitionItemId: string;
    inventoryItemId: string;
    storageLocationId: string;
    quantityIssued: number;
  }[];
};

export type FulfillmentDetails = {
  fulfillmentId: string;
  requisitionId: string;
  requisitionNumber: string;
  requestingDepartmentId: string;
  requestingDepartmentCode: string | null;
  requestingDepartmentName: string | null;
  requestedByEmployeeId: string;
  requestedByEmployeeName: string | null;
  requestedAtUtc: string;
  purpose: string;
  finalApprovedAtUtc: string;
  fulfillmentStatus: string;
  acceptedByEmployeeId: string;
  acceptedByEmployeeName: string | null;
  acceptedAtUtc: string;
  processingEmployeeId: string | null;
  processingEmployeeName: string | null;
  isVerified: boolean;
  verifiedByEmployeeId: string | null;
  verifiedAtUtc: string | null;
  receivedByEmployeeId: string | null;
  lastReceivedAtUtc: string | null;
  completedAtUtc: string | null;
  holdReason: string | null;
  approval: FulfillmentApproval;
  items: FulfillmentItem[];
  pickingRecords: FulfillmentPickingRecord[];
  packages: FulfillmentPackage[];
  events: FulfillmentEvent[];
  issuances: FulfillmentIssuanceHistory[];
};

export type FulfillmentWarehouse = {
  warehouseId: string;
  code: string;
  name: string;
  isActive: boolean;
};

export type FulfillmentStorageLocation = {
  storageLocationId: string;
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  code: string;
  name: string;
  isActive: boolean;
};

export type FulfillmentAvailability = {
  inventoryItemId: string;
  totalAvailable: number;
  locations: {
    warehouseId: string;
    storageLocationId: string;
    quantityOnHand: number;
  }[];
};

export type FulfillmentDashboardAccessScope =
  | "Global"
  | "ProcessingDepartment"
  | "RequestingDepartment"
  | string;

export type FulfillmentDashboardSummary = {
  openRequisitions: number;
  completedRequisitions: number;
  openDeliveries: number;
  dispatchedDeliveries: number;
};

export type FulfillmentDashboardRequisitionProgress = {
  requisitionId: string;
  requisitionNumber: string;
  fulfillmentStatus: string;
  finalApprovedAtUtc: string | null;
  itemCount: number;
  approvedQuantity: number;
  issuedQuantity: number;
  receivedQuantity: number;
};

export type FulfillmentDashboardDeliveryProgress = {
  deliveryId: string;
  requisitionId: string;
  deliveryNumber: string;
  status: string;
  createdAtUtc: string;
  readyForDispatchAtUtc: string | null;
  dispatchedAtUtc: string | null;
  receivingStatus: string | null;
};

export type FulfillmentDashboardDuration = {
  averageHours: number | null;
  sampleCount: number;
};

export type FulfillmentDashboardTimings = {
  approvalToAcceptance: FulfillmentDashboardDuration;
  acceptanceToVerification: FulfillmentDashboardDuration;
  issuanceToDispatch: FulfillmentDashboardDuration;
  dispatchToFirstReceiving: FulfillmentDashboardDuration;
};

export type FulfillmentDashboardActivity = {
  id: string;
  activityType: string;
  requisitionId: string;
  requisitionNumber: string | null;
  referenceNumber: string | null;
  occurredAtUtc: string;
};

export type FulfillmentDashboardOperations = {
  pendingAcceptance: number;
  inProgress: number;
  onHold: number;
  preparingDeliveries: number;
  readyForDispatchDeliveries: number;
  dispatchedDeliveries: number;
  acceptedFulfillmentRecords: number;
  issuedFulfillmentRecords: number;
  itemsBeingPrepared: number;
  itemsAwaitingVerification: number;
  itemsReadyForIssuance: number;
  dispatchedAwaitingReceivingDeliveries: number;
  partiallyReceivedDeliveries: number;
  openDiscrepancies: number;
  underReviewDiscrepancies: number;
  resolvedDiscrepancies: number;
  completedFulfillments: number;
  timings: FulfillmentDashboardTimings;
  recentActivity: FulfillmentDashboardActivity[];
};

export type FulfillmentDashboardStatusCount = {
  status: string;
  count: number;
};

export type FulfillmentDashboardDiscrepancy = {
  discrepancyId: string;
  deliveryId: string;
  deliveryNumber: string | null;
  requisitionNumber: string | null;
  type: string;
  status: string;
  discrepancyQuantity: number;
  description: string;
  recordedAtUtc: string;
  resolvedAtUtc: string | null;
};

export type FulfillmentDashboardRequesting = {
  requisitionStatuses: FulfillmentDashboardStatusCount[];
  itemCount: number;
  itemsFullyIssued: number;
  itemsPartiallyIssued: number;
  itemsNotIssued: number;
  approvedQuantity: number;
  issuedQuantity: number;
  receivedQuantity: number;
  outstandingIssueQuantity: number;
  outstandingReceiptQuantity: number;
  dispatchedDeliveries: number;
  receivedDeliveries: number;
  partiallyReceivedDeliveries: number;
  outstandingDeliveries: number;
  openDiscrepancies: number;
  underReviewDiscrepancies: number;
  resolvedDiscrepancies: number;
  discrepancies: FulfillmentDashboardDiscrepancy[];
};

export type FulfillmentDashboardStockMovement = {
  transactionId: string;
  inventoryItemId: string;
  itemCode: string;
  itemName: string;
  transactionType: string;
  quantity: number;
  quantityBefore: number;
  quantityAfter: number;
  referenceNumber: string | null;
  remarks: string | null;
  storageLocationCode: string | null;
  storageLocationName: string | null;
  requisitionId: string | null;
  requisitionNumber: string | null;
  createdAtUtc: string;
};

export type FulfillmentDashboardRequisitionActivity = {
  requisitionId: string;
  requisitionNumber: string;
  departmentName: string | null;
  status: string;
  requestedAtUtc: string;
  itemCount: number;
  purpose: string;
};

export type FulfillmentDashboardInventory = {
  totalItems: number;
  totalStockBalances: number;
  lowStockItems: number;
  outOfStockItems: number;
  totalQuantityOnHand: number;
  recentStockMovements: FulfillmentDashboardStockMovement[];
  recentRequisitions: FulfillmentDashboardRequisitionActivity[];
};

export type FulfillmentDashboard = {
  accessScope: FulfillmentDashboardAccessScope;
  departmentId: string | null;
  summary: FulfillmentDashboardSummary;
  requisitions: FulfillmentDashboardRequisitionProgress[];
  deliveries: FulfillmentDashboardDeliveryProgress[];
  operations: FulfillmentDashboardOperations | null;
  requesting: FulfillmentDashboardRequesting | null;
  inventory: FulfillmentDashboardInventory | null;
};

export type AllocateFulfillmentItemRequest = {
  quantity: number;
  remarks?: string | null;
};

export type CreateFulfillmentPackageRequest = {
  requestId: string;
  packageNumber?: string | null;
  remarks?: string | null;
  items: { requisitionItemId: string; quantityPacked: number }[];
};

export type FulfillmentPickingDocument = {
  fulfillmentId: string;
  requisitionId: string;
  requisitionNumber: string;
  requestingDepartmentId: string;
  requestingDepartmentCode: string | null;
  requestingDepartmentName: string | null;
  processingDepartmentId: string;
  processingDepartmentCode: string | null;
  processingDepartmentName: string | null;
  generatedAtUtc: string;
  lines: {
    pickingRecordId: string;
    requisitionItemId: string;
    inventoryItemId: string;
    stockNumber: string | null;
    itemName: string | null;
    unitOfMeasure: string | null;
    warehouseId: string;
    warehouseCode: string | null;
    warehouseName: string | null;
    storageLocationId: string;
    storageLocationCode: string | null;
    storageLocationName: string | null;
    quantityPicked: number;
    pickedByEmployeeId: string;
    pickedByEmployeeName: string | null;
    remarks: string | null;
    pickedAtUtc: string;
  }[];
};

export type FulfillmentPackingDocument = {
  fulfillmentId: string;
  requisitionId: string;
  requisitionNumber: string;
  requestingDepartmentId: string;
  requestingDepartmentCode: string | null;
  requestingDepartmentName: string | null;
  processingDepartmentId: string;
  processingDepartmentCode: string | null;
  processingDepartmentName: string | null;
  generatedAtUtc: string;
  packageCount: number;
  totalQuantityPacked: number;
  packages: {
    packageId: string;
    packageNumber: string;
    packedByEmployeeId: string;
    packedByEmployeeName: string | null;
    remarks: string | null;
    packedAtUtc: string;
    items: {
      requisitionItemId: string;
      inventoryItemId: string;
      stockNumber: string | null;
      itemName: string | null;
      unitOfMeasure: string | null;
      quantityPacked: number;
    }[];
  }[];
};

export type PrepareFulfillmentItemRequest = {
  warehouseId: string;
  storageLocationId: string;
  quantity: number;
  remarks?: string | null;
};

export type IssueFulfillmentRequest = {
  requestId: string;
  remarks?: string | null;
  items: { requisitionItemId: string; quantityIssued: number }[];
};

export const FULFILLMENT_STATUS_LABELS: Record<string, string> = {
  Pending: "Pending acceptance",
  Accepted: "Accepted",
  Preparing: "Preparing",
  PartiallyPrepared: "Partially prepared",
  ReadyForRelease: "Ready for release",
  PartiallyReleased: "Partially released",
  Released: "Released",
  PartiallyReceived: "Partially received",
  Completed: "Completed",
  OnHold: "On hold",
  Cancelled: "Cancelled",
};

export function formatFulfillmentStatus(status: string): string {
  return FULFILLMENT_STATUS_LABELS[status] ?? status;
}

export function formatEventType(eventType: string): string {
  return eventType
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/^./, (char) => char.toUpperCase());
}
