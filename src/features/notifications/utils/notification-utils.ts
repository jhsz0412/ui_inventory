import type {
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
};

export function getNotificationTitle(notification: NotificationItem): string {
  const title = notification.title?.trim();
  if (title) return title;

  return NOTIFICATION_TYPE_TITLES[notification.type] ?? "Notification";
}

export function getNotificationMessage(notification: NotificationItem): string {
  return notification.message?.trim() ?? "";
}

/**
 * Only internal application routes are accepted. External URLs are rejected
 * so a notification payload can never redirect the user off-site.
 */
export function getSafeNotificationRoute(
  route: string | null | undefined,
): string | null {
  if (!route) return null;

  const normalized = route.trim();

  if (
    !normalized.startsWith("/") ||
    normalized.startsWith("//") ||
    normalized.includes("://")
  ) {
    return null;
  }

  return normalized;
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
