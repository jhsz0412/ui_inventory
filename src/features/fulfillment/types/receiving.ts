export type ReceivingStatus = "PendingReceiving" | "PartiallyReceived" | "Received";
export type ReceivingExceptionStatus = "Open" | "UnderReview" | "Resolved";
export const discrepancyTypes = {
  MissingQuantity: "Missing quantity",
  DamagedItem: "Damaged item",
  IncorrectItem: "Incorrect item",
  IncorrectQuantity: "Incorrect quantity",
  DeliveryNotAccepted: "Delivery not accepted",
  Other: "Other operational issue",
} as const;

export type ReceivingDelivery = {
  id: string;
  deliveryNumber: string;
  requisitionId: string;
  requisitionNumber: string | null;
  requestingDepartment: string | null;
  fulfillmentId: string | null;
  dispatchedAtUtc: string;
  status: ReceivingStatus;
  expectedQuantity: number;
  receivedQuantity: number;
  remainingQuantity: number;
  openExceptions: number;
  underReviewExceptions: number;
  resolvedExceptions: number;
};

export type ReceivingItem = {
  id: string;
  inventoryItemId: string;
  itemName: string | null;
  unitOfMeasure: string | null;
  storageLocationCode: string | null;
  expectedQuantity: number;
  receivedQuantity: number;
  remainingQuantity: number;
  returnedQuantity: number;
};

export type ReceiptItem = { deliveryItemId: string; quantityReceived: number };

export type DeliveryReceipt = {
  id: string;
  recordedByEmployeeId: string;
  receivedByEmployeeId: string;
  receiverDepartmentId: string;
  receiverName: string;
  receiverDepartment: string;
  previousStatus: ReceivingStatus;
  newStatus: ReceivingStatus;
  receivedAtUtc: string;
  remarks: string | null;
  items: ReceiptItem[];
};

export type ReceivingException = {
  id: string;
  deliveryItemId: string;
  type: keyof typeof discrepancyTypes;
  status: ReceivingExceptionStatus;
  expectedQuantity: number;
  receivedQuantity: number;
  discrepancyQuantity: number;
  description: string;
  recordedByEmployeeId: string;
  recordedAtUtc: string;
  reviewedByEmployeeId: string | null;
  reviewedAtUtc: string | null;
  resolvedByEmployeeId: string | null;
  resolvedAtUtc: string | null;
  resolutionRemarks: string | null;
  actionTaken: string | null;
  relatedReturnId: string | null;
  warehouseReturnNumber: string | null;
};

export type ReceivingReturn = {
  id: string;
  deliveryItemId: string;
  quantity: number;
  reason: string;
  processedByEmployeeId: string;
  returnedAtUtc: string;
  storageLocationId: string | null;
  storageLocationLabel: string | null;
  warehouseReturnId: string | null;
  warehouseReturnNumber: string | null;
};

export type ReceivingDeliveryDetails = {
  delivery: ReceivingDelivery;
  issuanceId: string;
  issuanceNumber: string;
  items: ReceivingItem[];
  receipts: DeliveryReceipt[];
  exceptions: ReceivingException[];
  returns: ReceivingReturn[];
};

export type ReceivingEmployee = {
  id: string;
  name: string;
  departmentId: string;
  department: string;
};

export type ReceiveDeliveryRequest = {
  requestId: string;
  receivedByEmployeeId: string;
  items: ReceiptItem[];
  remarks: string | null;
};

export type ReceivingExceptionRequest = {
  requestId: string;
  deliveryItemId: string;
  type: keyof typeof discrepancyTypes;
  quantity: number;
  description: string;
};

export type ReceivingResolutionRequest = {
  requestId: string;
  remarks: string;
  actionTaken: string;
  relatedReturnId: string | null;
};

export type ReceivingReturnRequest = {
  requestId: string;
  deliveryItemId: string;
  quantity: number;
  reason: string;
  storageLocationId: string | null;
  restoreStock: boolean;
};
