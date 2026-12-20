export type NotificationSeverity = "Critical" | "Standard" | "Audit";

export type NotificationType =
  | "PpmpSubmitted"
  | "PpmpReturned"
  | "PpmpRejected"
  | "PpmpStepCompleted"
  | "PpmpFullyApproved"
  | "PpmpCancelled"
  | "RequisitionSubmitted"
  | "RequisitionStepCompleted"
  | "RequisitionFullyApproved"
  | "RequisitionRejected"
  | "RequisitionReturned"
  | "RequisitionCancelled"
  | "RequisitionReadyForProcessing"
  | "RequisitionApprovalWorkflowMissing"
  | "ApprovalWorkflowNoValidApprover"
  | "FulfillmentPreparationStarted"
  | "FulfillmentStockShortage"
  | "FulfillmentCancelled"
  | "RequisitionPartiallyIssued"
  | "RequisitionFullyIssued"
  | "RequisitionIssuanceReturned"
  | "RequisitionIssuanceCorrected"
  | "DeliveryCreated"
  | "DeliveryPreparationStarted"
  | "DeliveryReadyForDispatch"
  | "DeliveryDispatched"
  | "RequisitionFulfilledByDelivery"
  | "DeliveryCancelled"
  | "DeliveryFulfillmentRecovered"
  | "InventoryLowStock"
  | "InventoryOutOfStock"
  | "InventoryStockTransferCompleted"
  | "InventoryStockAdjustmentCompleted"
  | "EmployeeDeactivated"
  | "RolePermissionChanged"
  | "ProcessingDepartmentConfigurationMissing"
  | "PpmpApprovalWorkflowMissing";

export type NotificationCategory =
  | "planning"
  | "approvals"
  | "requisitions"
  | "fulfillment"
  | "delivery"
  | "inventory"
  | "system";

export type NotificationConnectionStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "reconnecting"
  | "disconnected"
  | "failed";

export type NotificationItem = {
  id: string;
  type: NotificationType;
  severity: NotificationSeverity;
  title: string;
  message: string;
  route: string | null;
  isRead: boolean;
  createdAtUtc: string;
  readAtUtc: string | null;
};

export type NotificationPage = {
  items: NotificationItem[];
  page: number;
  pageSize: number;
  totalCount: number;
  unreadCount: number;
};

export type NotificationUnreadCount = {
  count: number;
};

export type NotificationMarkAllReadResult = {
  updatedCount: number;
};

export type NotificationToast = {
  id: string;
  title: string;
  message: string;
  route: string | null;
};
