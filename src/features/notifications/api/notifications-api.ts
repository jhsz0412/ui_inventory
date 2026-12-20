import { apiRequest } from "@/services/api-client";
import type {
  NotificationMarkAllReadResult,
  NotificationPage,
  NotificationUnreadCount,
} from "@/features/notifications/types/notification";

export const notificationsQueryKey = ["notifications"] as const;
export const notificationsHistoryQueryKey = [
  ...notificationsQueryKey,
  "history",
] as const;
export const notificationUnreadCountQueryKey = [
  ...notificationsQueryKey,
  "unread-count",
] as const;

export type NotificationHistoryParams = {
  page?: number;
  pageSize?: number;
  unreadOnly?: boolean;
};

function buildHistoryQuery(params: NotificationHistoryParams) {
  const query = new URLSearchParams();

  if (params.page !== undefined) {
    query.set("page", String(params.page));
  }

  if (params.pageSize !== undefined) {
    query.set("pageSize", String(params.pageSize));
  }

  if (params.unreadOnly) {
    query.set("unreadOnly", "true");
  }

  const serialized = query.toString();

  return serialized ? `?${serialized}` : "";
}

export function getNotificationHistory(
  params: NotificationHistoryParams = {},
) {
  return apiRequest<NotificationPage>(
    `/api/notifications${buildHistoryQuery(params)}`,
  );
}

export function getUnreadNotificationCount() {
  return apiRequest<NotificationUnreadCount>(
    "/api/notifications/unread-count",
  );
}

export function markNotificationRead(notificationId: string) {
  return apiRequest<void>(`/api/notifications/${notificationId}/read`, {
    method: "POST",
  });
}

export function markAllNotificationsRead() {
  return apiRequest<NotificationMarkAllReadResult>(
    "/api/notifications/read-all",
    {
      method: "POST",
    },
  );
}

export function markNotificationsReadByRoute(route: string) {
  return apiRequest<NotificationMarkAllReadResult>(
    "/api/notifications/read-by-route",
    {
      method: "POST",
      body: { route },
    },
  );
}
