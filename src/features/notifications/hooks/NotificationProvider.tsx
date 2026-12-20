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
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/features/auth/hooks/use-auth";
import { getNotificationHubClient } from "@/features/notifications/api/notification-hub";
import {
  getNotificationHistory,
  markAllNotificationsRead,
  markNotificationRead,
  markNotificationsReadByRoute,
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
  isUnreadForBadge,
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
} from "@/features/notifications/types/notification";

const PAGE_SIZE = 20;
const TOAST_DURATION_MS = 10_000;
const LIVE_REFRESH_DELAY_MS = 400;

type NotificationProviderProps = {
  children: ReactNode;
};

export default function NotificationProvider({
  children,
}: NotificationProviderProps) {
  const { isAuthenticated, accessToken, user } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated) {
      queryClient.removeQueries({ queryKey: notificationsQueryKey });
    }
  }, [isAuthenticated, queryClient]);

  if (!isAuthenticated || !accessToken || !user) return children;

  return (
    <NotificationSession key={user.id} userId={user.id} accessToken={accessToken}>
      {children}
    </NotificationSession>
  );
}

function NotificationSession({
  children,
  userId,
  accessToken,
}: NotificationProviderProps & { userId: string; accessToken: string }) {
  const queryClient = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();

  const [soundEnabled, setSoundEnabled] = useState(
    readNotificationSoundPreference,
  );
  const [toasts, setToasts] = useState<NotificationToast[]>([]);
  const [liveNotifications, setLiveNotifications] = useState<NotificationItem[]>([]);
  const [isMarkingAllRead, setIsMarkingAllRead] = useState(false);
  const [connectionStatus, setConnectionStatus] =
    useState<NotificationConnectionStatus>("idle");
  const [isOnline, setIsOnline] = useState(
    () => typeof navigator === "undefined" || navigator.onLine !== false,
  );
  const toastTimers = useRef<Map<string, number>>(new Map());
  const seenNotificationIds = useRef<Set<string>>(new Set());
  const pendingNotificationIds = useRef<Set<string>>(new Set());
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

  const historyKey = useMemo(
    () => [...notificationsHistoryQueryKey, userId] as const,
    [userId],
  );
  const historyQuery = useInfiniteQuery({
    queryKey: historyKey,
    queryFn: ({ pageParam }) =>
      getNotificationHistory({ page: pageParam, pageSize: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.page * lastPage.pageSize < lastPage.totalCount
        ? lastPage.page + 1
        : undefined,
    staleTime: 15_000,
  });

  const { notifications, unreadCount } = useMemo(() => {
    const pages = historyQuery.data?.pages ?? [];
    const items = new Map<string, NotificationItem>();
    for (const page of pages) {
      for (const item of page.items) items.set(item.id, item);
    }
    const pending = liveNotifications.filter((item) => !items.has(item.id));

    return {
      notifications:
        pending.length === 0
          ? [...items.values()]
          : [...pending, ...items.values()].sort(
              (left, right) =>
                Date.parse(right.createdAtUtc) - Date.parse(left.createdAtUtc),
            ),
      unreadCount:
        (pages[0]?.unreadCount ?? 0) + pending.filter(isUnreadForBadge).length,
    };
  }, [historyQuery.data, liveNotifications]);

  const invalidateNotificationQueries = useCallback(
    () => queryClient.invalidateQueries({ queryKey: historyKey }),
    [queryClient, historyKey],
  );

  const dismissToast = useCallback((toastId: string) => {
    const timer = toastTimers.current.get(toastId);

    if (timer !== undefined) {
      window.clearTimeout(timer);
      toastTimers.current.delete(toastId);
    }

    setToasts((current) => current.filter((toast) => toast.id !== toastId));
  }, []);

  const showToast = useCallback((notification: NotificationItem) => {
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

    if (notification.severity === "Critical" && soundEnabledRef.current) {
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
      if (seenNotificationIds.current.has(notification.id)) return false;
      seenNotificationIds.current.add(notification.id);

      const cached = queryClient.getQueryData<
        InfiniteData<NotificationPage>
      >(historyKey);
      for (const page of cached?.pages ?? []) {
        const existing = page.items.find((item) => item.id === notification.id);
        if (existing) {
          if (!existing.isRead) showToast(existing);
          return false;
        }
      }

      setLiveNotifications((current) => [...current, notification]);
      if (!notification.isRead) showToast(notification);
      return true;
    },
    [queryClient, historyKey, showToast],
  );

  // One shared connection per authenticated session. Reconnect restores
  // missed notifications by re-reading the persisted history over REST.
  useEffect(() => {
    const client = getNotificationHubClient();
    const pendingIds = pendingNotificationIds.current;
    let refreshTimer: number | undefined;
    let refreshing = false;
    let refreshRequested = false;
    let disposed = false;

    const scheduleRefresh = () => {
      refreshRequested = true;
      if (disposed || refreshing || refreshTimer !== undefined) return;
      refreshTimer = window.setTimeout(() => {
        refreshTimer = undefined;
        void refresh();
      }, LIVE_REFRESH_DELAY_MS);
    };

    const refresh = async () => {
      refreshing = true;
      refreshRequested = false;
      const filters = { queryKey: historyKey };
      const alreadyFetching = queryClient.isFetching(filters) > 0;
      const snapshot = new Set(pendingIds);

      try {
        // Keep an in-flight history load intact, including Load more.
        await queryClient.invalidateQueries(filters, {
          cancelRefetch: false,
          throwOnError: true,
        });
        if (
          !disposed &&
          !alreadyFetching &&
          queryClient.getQueryState(historyKey)?.fetchStatus === "idle"
        ) {
          setLiveNotifications((current) =>
            current.filter((item) => !snapshot.has(item.id)),
          );
          for (const id of snapshot) pendingIds.delete(id);
        }
      } catch {
        // Keep pushed items visible until a later refresh succeeds.
      } finally {
        refreshing = false;
        if (alreadyFetching || refreshRequested) scheduleRefresh();
      }
    };

    const unsubscribe = client.subscribe({
      onNotification: (notification) => {
        if (handleIncomingNotification(notification)) {
          pendingIds.add(notification.id);
          scheduleRefresh();
        }
      },
      onStatusChange: setConnectionStatus,
      onConnected: scheduleRefresh,
      onReadStateChanged: scheduleRefresh,
    });

    void client.start(accessToken);

    return () => {
      disposed = true;
      window.clearTimeout(refreshTimer);
      unsubscribe();
      void client.stop();
    };
  }, [accessToken, handleIncomingNotification, historyKey, queryClient]);

  // Track browser connectivity and refresh missed notifications when the
  // connection comes back.
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);

      const client = getNotificationHubClient();
      void client.start(accessToken);
      void invalidateNotificationQueries();
    };

    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [accessToken, invalidateNotificationQueries]);

  // Opening a linked route auto-marks matching unread notifications as read.
  useEffect(() => {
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
  }, [location.pathname, invalidateNotificationQueries]);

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
  }, [historyQuery]);

  const retryConnection = useCallback(() => {
    void getNotificationHubClient().start(accessToken);
  }, [accessToken]);

  const isLoading = historyQuery.isLoading && notifications.length === 0;
  const isError = historyQuery.isError && notifications.length === 0;

  const value = useMemo<NotificationCenterValue>(
    () => ({
      notifications,
      unreadCount,
      isLoading,
      isError,
      errorMessage: isError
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
      isLoading,
      isError,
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
