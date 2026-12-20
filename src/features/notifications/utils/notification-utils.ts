import type {
  NotificationCategory,
  NotificationItem,
  NotificationSeverity,
  NotificationType,
} from "@/features/notifications/types/notification";

/**
 * Fallback titles keyed by the explicit notification type. The backend sends
 * the authoritative title and message; this map keeps the feed readable if a
 * future server version omits one.
 */
export const NOTIFICATION_TYPE_TITLES: Record<NotificationType, string> = {
  PpmpSubmitted: "PPMP submitted for approval",
  PpmpReturned: "PPMP returned for revision",
  PpmpRejected: "PPMP rejected",
  PpmpStepCompleted: "PPMP approval step completed",
  PpmpFullyApproved: "PPMP fully approved",
  PpmpCancelled: "PPMP approval cancelled",
  RequisitionSubmitted: "Requisition submitted for approval",
  RequisitionStepCompleted: "Requisition approval step completed",
  RequisitionFullyApproved: "Requisition fully approved",
  RequisitionRejected: "Requisition rejected",
  RequisitionReturned: "Requisition returned for revision",
  RequisitionCancelled: "Requisition cancelled",
  RequisitionReadyForProcessing: "Requisition ready for processing",
  RequisitionApprovalWorkflowMissing: "Requisition approval workflow is missing",
  ApprovalWorkflowNoValidApprover: "Approval workflow has no valid approver",
  FulfillmentPreparationStarted: "Fulfillment preparation started",
  FulfillmentStockShortage: "Insufficient stock for fulfillment",
  FulfillmentCancelled: "Fulfillment cancelled",
  RequisitionPartiallyIssued: "Requisition partially issued",
  RequisitionFullyIssued: "Requisition fully issued",
  RequisitionIssuanceReturned: "Issuance returned",
  RequisitionIssuanceCorrected: "Issuance corrected",
  DeliveryCreated: "Delivery created",
  DeliveryPreparationStarted: "Delivery preparation started",
  DeliveryReadyForDispatch: "Delivery ready for dispatch",
  DeliveryDispatched: "Delivery dispatched",
  RequisitionFulfilledByDelivery: "Requisition fulfilled",
  DeliveryCancelled: "Delivery cancelled",
  DeliveryFulfillmentRecovered: "Requisition fulfillment recovered",
  InventoryLowStock: "Low stock warning",
  InventoryOutOfStock: "Out of stock warning",
  InventoryStockTransferCompleted: "Stock transfer completed",
  InventoryStockAdjustmentCompleted: "Stock adjustment completed",
  EmployeeDeactivated: "Employee deactivated",
  RolePermissionChanged: "Role or permission changed",
  ProcessingDepartmentConfigurationMissing:
    "Processing department is not configured",
  PpmpApprovalWorkflowMissing: "PPMP approval workflow is missing",
};

export const NOTIFICATION_CATEGORY_LABELS: Record<NotificationCategory, string> = {
  planning: "Planning",
  approvals: "Approvals",
  requisitions: "Requisitions",
  fulfillment: "Fulfillment",
  delivery: "Delivery",
  inventory: "Inventory",
  system: "System",
};

export const NOTIFICATION_CATEGORY_ORDER: NotificationCategory[] = [
  "planning",
  "approvals",
  "requisitions",
  "fulfillment",
  "delivery",
  "inventory",
  "system",
];

/** Groups notification types into the domains used by the feed filter. */
export function getNotificationCategory(
  type: NotificationType,
): NotificationCategory {
  if (
    type === "ApprovalWorkflowNoValidApprover" ||
    type === "RequisitionApprovalWorkflowMissing" ||
    type === "PpmpApprovalWorkflowMissing"
  ) {
    return "approvals";
  }
  if (type.startsWith("Ppmp")) return "planning";
  if (type.startsWith("Inventory")) return "inventory";
  if (type.startsWith("Delivery") || type === "RequisitionFulfilledByDelivery") {
    return "delivery";
  }
  if (
    type.startsWith("Fulfillment") ||
    type.startsWith("RequisitionIssuance") ||
    type === "RequisitionPartiallyIssued" ||
    type === "RequisitionFullyIssued"
  ) {
    return "fulfillment";
  }
  if (
    type === "EmployeeDeactivated" ||
    type === "RolePermissionChanged" ||
    type === "ProcessingDepartmentConfigurationMissing"
  ) {
    return "system";
  }
  return "requisitions";
}

export function getNotificationTitle(notification: NotificationItem): string {
  const title = notification.title?.trim();
  if (title) return title;

  return NOTIFICATION_TYPE_TITLES[notification.type] ?? "Notification";
}

export function getNotificationMessage(notification: NotificationItem): string {
  return notification.message?.trim() ?? "";
}

const UUID_PATTERN =
  "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

const KNOWN_NOTIFICATION_ROUTES: RegExp[] = [
  /^\/planning\/ppmps$/i,
  new RegExp(`^/planning/ppmps/${UUID_PATTERN}(/utilization)?$`, "i"),
  /^\/planning\/fiscal-years$/i,
  /^\/requisitions(\/(overview|tracking|history))?$/i,
  new RegExp(`^/requisitions/${UUID_PATTERN}(/fulfillment|/slip)?$`, "i"),
  new RegExp(`^/requisitions/tracking/${UUID_PATTERN}$`, "i"),
  new RegExp(`^/requisitions/history/${UUID_PATTERN}$`, "i"),
  /^\/approvals\/workflows$/i,
  /^\/approvals\/inbox$/i,
  new RegExp(`^/approvals/inbox/${UUID_PATTERN}$`, "i"),
  /^\/fulfillment(\/(processing|receiving|dispatch))?$/i,
  new RegExp(`^/fulfillment/${UUID_PATTERN}$`, "i"),
  /^\/inventory\/stock$/i,
  /^\/organization\/(employees|departments|roles|permissions|users)$/i,
  /^\/settings\/menu-groups$/i,
];

function isKnownNotificationRoute(route: string): boolean {
  return KNOWN_NOTIFICATION_ROUTES.some((pattern) => pattern.test(route));
}

/**
 * Only internal application routes that match an existing page are accepted.
 * External URLs and missing routes are rejected so a notification payload can
 * never redirect the user off-site or to a dead page. Permission checks stay
 * in the router guards, which still run after navigation.
 */
export function getSafeNotificationRoute(
  route: string | null | undefined,
): string | null {
  if (!route) return null;

  const normalized = route.trim();

  if (
    !normalized.startsWith("/") ||
    normalized.startsWith("//") ||
    normalized.includes("://") ||
    normalized.includes("\\") ||
    /\s/.test(normalized)
  ) {
    return null;
  }

  const normalizedPath =
    normalized.length > 1 ? normalized.replace(/\/+$/, "") : normalized;

  return isKnownNotificationRoute(normalizedPath) ? normalizedPath : null;
}

/** Audit entries are persisted history only and never pop the bell badge. */
export function countsTowardBadge(severity: NotificationSeverity): boolean {
  return severity !== "Audit";
}

export function isUnreadForBadge(notification: NotificationItem): boolean {
  return !notification.isRead && countsTowardBadge(notification.severity);
}

/** Critical notifications are the only severity that raises a toast. */
export function shouldShowToast(notification: NotificationItem): boolean {
  return notification.severity === "Critical";
}

export function formatNotificationTime(value: string): string {
  const timestamp = Date.parse(value);

  if (!Number.isFinite(timestamp)) return "";

  const elapsedSeconds = Math.floor((Date.now() - timestamp) / 1000);

  if (elapsedSeconds < 60) return "Just now";

  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  if (elapsedMinutes < 60) return `${elapsedMinutes}m ago`;

  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) return `${elapsedHours}h ago`;

  const elapsedDays = Math.floor(elapsedHours / 24);
  if (elapsedDays < 7) return `${elapsedDays}d ago`;

  return new Date(timestamp).toLocaleDateString();
}
