import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  useInfiniteQuery,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { getNotificationHubClient } from "@/features/notifications/api/notification-hub";
import {
  getNotificationHistory,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
  markNotificationsReadByRoute,
  notificationUnreadCountQueryKey,
  notificationsHistoryQueryKey,
  notificationsQueryKey,
} from "@/features/notifications/api/notifications-api";
import {
  NotificationCenterContext,
  type NotificationCenterValue,
} from "@/features/notifications/hooks/notification-center-context";
import NotificationToaster from "@/features/notifications/components/NotificationToaster";
import {
  getNotificationMessage,
  getNotificationTitle,
  getSafeNotificationRoute,
  shouldShowToast,
} from "@/features/notifications/utils/notification-utils";
import {
  playNotificationSound,
  readNotificationSoundPreference,
  saveNotificationSoundPreference,
} from "@/features/notifications/utils/notification-sound";
import type {
  NotificationConnectionStatus,
  NotificationItem,
  NotificationPage,
  NotificationToast,
  NotificationUnreadCount,
} from "@/features/notifications/types/notification";

const PAGE_SIZE = 20;
const TOAST_DURATION_MS = 10_000;

type NotificationProviderProps = {
  children: ReactNode;
};

export default function NotificationProvider({
  children,
}: NotificationProviderProps) {
  const { isAuthenticated, accessToken } = useAuth();
  const queryClient = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();

  const [soundEnabled, setSoundEnabled] = useState(
    readNotificationSoundPreference,
  );
  const [toasts, setToasts] = useState<NotificationToast[]>([]);
  const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);
  const [connectionStatus, setConnectionStatus] =
    useState<NotificationConnectionStatus>("idle");
  const [isOnline, setIsOnline] = useState(
    () => typeof navigator === "undefined" || navigator.onLine !== false,
  );
  const toastTimers = useRef<Map<string, number>>(new Map());
  const seenNotificationIds = useRef<Set<string>>(new Set());
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(
    () => () => {
      for (const timer of toastTimers.current.values()) {
        window.clearTimeout(timer);
      }
      toastTimers.current.clear();
    },
    [],
  );

  const historyQuery = useInfiniteQuery({
    queryKey: notificationsHistoryQueryKey,
    queryFn: ({ pageParam }) =>
      getNotificationHistory({ page: pageParam, pageSize: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.page * lastPage.pageSize < lastPage.totalCount
        ? lastPage.page + 1
        : undefined,
    enabled: isAuthenticated,
    staleTime: 15_000,
  });

  const unreadQuery = useQuery({
    queryKey: notificationUnreadCountQueryKey,
    queryFn: getUnreadNotificationCount,
    enabled: isAuthenticated,
    staleTime: 15_000,
  });

  const notifications = useMemo(
    () => historyQuery.data?.pages.flatMap((page) => page.items) ?? [],
    [historyQuery.data],
  );

  const unreadCount =
    unreadQuery.data?.count ??
    historyQuery.data?.pages[0]?.unreadCount ??
    0;

  const invalidateNotificationQueries = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: notificationsHistoryQueryKey }),
      queryClient.invalidateQueries({
        queryKey: notificationUnreadCountQueryKey,
      }),
    ]);
  }, [queryClient]);

  const dismissToast = useCallback((toastId: string) => {
    const timer = toastTimers.current.get(toastId);

    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimers.current.delete(toastId);
    }

    setToasts((current) => current.filter((toast) => toast.id !== toastId));
  }, []);

  const showToast = useCallback((notification: NotificationItem) => {
    if (!shouldShowToast(notification)) return;

    setToasts((current) =>
      current.some((toast) => toast.id === notification.id)
        ? current
        : [
            ...current,
            {
              id: notification.id,
              title: getNotificationTitle(notification),
              message: getNotificationMessage(notification),
              route: getSafeNotificationRoute(notification.route),
            },
          ],
    );

    if (soundEnabledRef.current) {
      playNotificationSound();
    }

    if (!toastTimers.current.has(notification.id)) {
      const timer = window.setTimeout(() => {
        toastTimers.current.delete(notification.id);
        setToasts((current) =>
          current.filter((toast) => toast.id !== notification.id),
        );
      }, TOAST_DURATION_MS);

      toastTimers.current.set(notification.id, timer);
    }
  }, []);

  const handleIncomingNotification = useCallback(
    (notification: NotificationItem) => {
      const cached = queryClient.getQueryData<
        InfiniteData<NotificationPage>
      >(notificationsHistoryQueryKey);

      // The same event can arrive both from REST hydration and SignalR, or be
      // replayed after a reconnect. Deduplicate on the persisted id before it
      // reaches the list, badge or toast. Tracking the id in a ref also blocks
      // a second copy before the REST refetch completes.
      const alreadyLoaded =
        cached?.pages.some((page) =>
          page.items.some((item) => item.id === notification.id),
        ) ?? false;

      if (alreadyLoaded || seenNotificationIds.current.has(notification.id)) {
        seenNotificationIds.current.add(notification.id);
        return;
      }

      seenNotificationIds.current.add(notification.id);
      showToast(notification);

      if (notification.severity !== "Audit") {
        queryClient.setQueryData<NotificationUnreadCount>(
          notificationUnreadCountQueryKey,
          (current) => ({ count: (current?.count ?? 0) + 1 }),
        );
      }

      void queryClient.invalidateQueries({
        queryKey: notificationsHistoryQueryKey,
      });
      void queryClient.invalidateQueries({
        queryKey: notificationUnreadCountQueryKey,
      });
    },
    [queryClient, showToast],
  );

  // One shared connection per authenticated session. Reconnect restores
  // missed notifications by re-reading the persisted history over REST.
  useEffect(() => {
    if (!isAuthenticated || !accessToken) return;

    const client = getNotificationHubClient();
    setConnectionStatus(client.getStatus());
    const unsubscribe = client.subscribe({
      onNotification: handleIncomingNotification,
      onStatusChange: setConnectionStatus,
      onReconnected: () => {
        void queryClient.invalidateQueries({
          queryKey: notificationsQueryKey,
        });
      },
    });

    void client.start(accessToken);

    return () => {
      unsubscribe();
      void client.stop();
    };
  }, [isAuthenticated, accessToken, handleIncomingNotification, queryClient]);

  // Clear all notification data when the session ends so a later user can
  // never see cached notifications from the previous session.
  useEffect(() => {
    if (isAuthenticated) return;

    for (const timer of toastTimers.current.values()) {
      window.clearTimeout(timer);
    }
    toastTimers.current.clear();
    seenNotificationIds.current.clear();
    setToasts([]);
    setConnectionStatus("idle");
    queryClient.removeQueries({ queryKey: notificationsQueryKey });
    void getNotificationHubClient().stop();
  }, [isAuthenticated, queryClient]);

  // Track browser connectivity and refresh missed notifications when the
  // connection comes back.
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);

      if (!isAuthenticated || !accessToken) return;

      const client = getNotificationHubClient();
      void client.start(accessToken);
      void queryClient.invalidateQueries({ queryKey: notificationsQueryKey });
    };

    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [isAuthenticated, accessToken, queryClient]);

  // Opening a linked route auto-marks matching unread notifications as read.
  useEffect(() => {
    if (!isAuthenticated) return;

    const route = location.pathname;
    let cancelled = false;

    void (async () => {
      try {
        const result = await markNotificationsReadByRoute(route);

        if (!cancelled && result.updatedCount > 0) {
          await invalidateNotificationQueries();
        }
      } catch {
        // Auto-dismiss is best effort and must never break navigation.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [location.pathname, isAuthenticated, invalidateNotificationQueries]);

  const markAsRead = useCallback(
    async (notificationId: string) => {
      try {
        await markNotificationRead(notificationId);
      } finally {
        await invalidateNotificationQueries();
      }
    },
    [invalidateNotificationQueries],
  );

  const markAllAsRead = useCallback(async () => {
    if (isMarkingAllRead) return;

    setIsMarkingAllRead(true);

    try {
      await markAllNotificationsRead();
    } finally {
      setIsMarkingAllRead(false);
      await invalidateNotificationQueries();
    }
  }, [invalidateNotificationQueries, isMarkingAllRead]);

  const toggleSound = useCallback(() => {
    setSoundEnabled((current) => {
      const next = !current;
      saveNotificationSoundPreference(next);
      return next;
    });
  }, []);

  const openToast = useCallback(
    (toast: NotificationToast) => {
      dismissToast(toast.id);
      void markAsRead(toast.id).catch(() => undefined);

      if (toast.route) {
        navigate(toast.route);
      }
    },
    [dismissToast, markAsRead, navigate],
  );

  const loadMore = useCallback(() => {
    if (historyQuery.hasNextPage && !historyQuery.isFetchingNextPage) {
      void historyQuery.fetchNextPage();
    }
  }, [historyQuery]);

  const refetch = useCallback(() => {
    void historyQuery.refetch();
    void unreadQuery.refetch();
  }, [historyQuery, unreadQuery]);

  const retryConnection = useCallback(() => {
    if (!isAuthenticated || !accessToken) return;

    void getNotificationHubClient().start(accessToken);
  }, [isAuthenticated, accessToken]);

  const value = useMemo<NotificationCenterValue>(
    () => ({
      notifications,
      unreadCount,
      isLoading: historyQuery.isLoading,
      isError: historyQuery.isError,
      errorMessage: historyQuery.isError
        ? "Could not load notifications. Try again."
        : null,
      refetch,
      isFetchingMore: historyQuery.isFetchingNextPage,
      hasMore: Boolean(historyQuery.hasNextPage),
      loadMore,
      markAllAsRead,
      markAsRead,
      isMarkingAllRead,
      soundEnabled,
      toggleSound,
      connectionStatus,
      isOnline,
      retryConnection,
      toasts,
      dismissToast,
      openToast,
    }),
    [
      notifications,
      unreadCount,
      historyQuery.isLoading,
      historyQuery.isError,
      refetch,
      historyQuery.isFetchingNextPage,
      historyQuery.hasNextPage,
      loadMore,
      markAllAsRead,
      markAsRead,
      isMarkingAllRead,
      soundEnabled,
      toggleSound,
      connectionStatus,
      isOnline,
      retryConnection,
      toasts,
      dismissToast,
      openToast,
    ],
  );

  return (
    <NotificationCenterContext.Provider value={value}>
      {children}
      <NotificationToaster />
    </NotificationCenterContext.Provider>
  );
}
