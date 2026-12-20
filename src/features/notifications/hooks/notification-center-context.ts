import { createContext } from "react";
import type {
  NotificationItem,
  NotificationToast,
} from "@/features/notifications/types/notification";

export type NotificationCenterValue = {
  notifications: NotificationItem[];
  unreadCount: number;
  isLoading: boolean;
  isFetchingMore: boolean;
  hasMore: boolean;
  loadMore: () => void;
  markAllAsRead: () => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  isMarkingAllRead: boolean;
  soundEnabled: boolean;
  toggleSound: () => void;
  toasts: NotificationToast[];
  dismissToast: (toastId: string) => void;
  openToast: (toast: NotificationToast) => void;
};

const noop = () => undefined;
const asyncNoop = async () => undefined;

/**
 * Safe idle state for components rendered without a NotificationProvider
 * (for example isolated layout tests). In the application the bell is always
 * mounted inside the provider in AppLayout.
 */
export const defaultNotificationCenterValue: NotificationCenterValue = {
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  isFetchingMore: false,
  hasMore: false,
  loadMore: noop,
  markAllAsRead: asyncNoop,
  markAsRead: asyncNoop,
  isMarkingAllRead: false,
  soundEnabled: false,
  toggleSound: noop,
  toasts: [],
  dismissToast: noop,
  openToast: noop,
};

export const NotificationCenterContext =
  createContext<NotificationCenterValue>(defaultNotificationCenterValue);
