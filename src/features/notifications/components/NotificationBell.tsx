import { useMemo, useState } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  RefreshCw,
  Volume2,
  VolumeX,
  WifiOff,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useNotificationCenter } from "@/features/notifications/hooks/use-notification-center";
import {
  formatNotificationTime,
  getNotificationCategory,
  getNotificationMessage,
  getNotificationTitle,
  getSafeNotificationRoute,
  isUnreadForBadge,
  NOTIFICATION_CATEGORY_LABELS,
  NOTIFICATION_CATEGORY_ORDER,
} from "@/features/notifications/utils/notification-utils";
import type {
  NotificationCategory,
  NotificationItem,
} from "@/features/notifications/types/notification";

type CategoryFilter = "all" | NotificationCategory;

export default function NotificationBell() {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    isLoading,
    isError,
    errorMessage,
    refetch,
    isFetchingMore,
    hasMore,
    loadMore,
    markAllAsRead,
    markAsRead,
    isMarkingAllRead,
    soundEnabled,
    toggleSound,
    connectionStatus,
    isOnline,
    retryConnection,
  } = useNotificationCenter();

  const [isOpen, setIsOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] =
    useState<CategoryFilter>("all");

  const filteredNotifications = useMemo(
    () =>
      categoryFilter === "all"
        ? notifications
        : notifications.filter(
            (notification) =>
              getNotificationCategory(notification.type) === categoryFilter,
          ),
    [notifications, categoryFilter],
  );

  function handleSelect(notification: NotificationItem) {
    setIsOpen(false);

    if (!notification.isRead) {
      void markAsRead(notification.id).catch(() => undefined);
    }

    const route = getSafeNotificationRoute(notification.route);

    if (route) {
      navigate(route);
    }
  }

  const hasConnectionProblem =
    connectionStatus === "failed" || connectionStatus === "disconnected";

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Notifications"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="relative rounded-lg border border-border p-2.5 text-muted-foreground hover:bg-muted"
      >
        <Bell size={18} />

        {unreadCount > 0 && (
          <span
            data-testid="notification-badge"
            className="absolute -right-1.5 -top-1.5 flex min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-5 text-destructive-foreground"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <button
            type="button"
            aria-label="Close notifications"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setIsOpen(false)}
          />

          <div
            role="dialog"
            aria-label="Notifications"
            className="absolute right-0 top-full z-50 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-card shadow-lg"
          >
            <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
              <div>
                <p className="text-sm font-semibold">Notifications</p>
                <p className="text-xs text-muted-foreground">
                  {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
                </p>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={
                    soundEnabled
                      ? "Mute notification sound"
                      : "Enable notification sound"
                  }
                  aria-pressed={soundEnabled}
                  title={
                    soundEnabled
                      ? "Mute notification sound"
                      : "Enable notification sound"
                  }
                  onClick={toggleSound}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {soundEnabled ? (
                    <Volume2 size={16} />
                  ) : (
                    <VolumeX size={16} />
                  )}
                </button>

                <button
                  type="button"
                  disabled={unreadCount === 0 || isMarkingAllRead}
                  onClick={() => void markAllAsRead().catch(() => undefined)}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <CheckCheck size={14} />
                  Mark all read
                </button>
              </div>
            </div>

            {!isOnline ? (
              <div
                role="status"
                data-testid="notification-offline"
                className="flex items-center gap-2 border-b border-border bg-muted/50 px-4 py-2 text-xs text-muted-foreground"
              >
                <WifiOff size={14} aria-hidden="true" />
                You are offline. Notifications will refresh when you reconnect.
              </div>
            ) : connectionStatus === "reconnecting" ? (
              <div
                role="status"
                data-testid="notification-reconnecting"
                className="flex items-center gap-2 border-b border-border bg-muted/50 px-4 py-2 text-xs text-muted-foreground"
              >
                <RefreshCw
                  size={14}
                  className="animate-spin"
                  aria-hidden="true"
                />
                Reconnecting to live updates...
              </div>
            ) : hasConnectionProblem ? (
              <div
                role="alert"
                data-testid="notification-connection-error"
                className="flex items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-2 text-xs text-muted-foreground"
              >
                <span className="flex items-center gap-2">
                  <WifiOff size={14} aria-hidden="true" />
                  Live updates are disconnected.
                </span>
                <button
                  type="button"
                  onClick={retryConnection}
                  className="font-medium text-foreground underline-offset-2 hover:underline"
                >
                  Retry
                </button>
              </div>
            ) : null}

            {notifications.length > 0 && (
              <div className="flex items-center gap-2 border-b border-border px-4 py-2">
                <label
                  htmlFor="notification-category-filter"
                  className="text-xs text-muted-foreground"
                >
                  Show
                </label>
                <select
                  id="notification-category-filter"
                  aria-label="Filter notifications by category"
                  value={categoryFilter}
                  onChange={(event) =>
                    setCategoryFilter(event.target.value as CategoryFilter)
                  }
                  className="rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground"
                >
                  <option value="all">All notifications</option>
                  {NOTIFICATION_CATEGORY_ORDER.map((category) => (
                    <option key={category} value={category}>
                      {NOTIFICATION_CATEGORY_LABELS[category]}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="max-h-96 overflow-y-auto">
              {isError && notifications.length === 0 ? (
                <div
                  data-testid="notification-error"
                  className="flex flex-col items-center gap-2 px-4 py-6 text-center text-sm text-muted-foreground"
                >
                  <p>{errorMessage ?? "Could not load notifications."}</p>
                  <button
                    type="button"
                    onClick={refetch}
                    className="rounded-md border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted"
                  >
                    Retry
                  </button>
                </div>
              ) : isLoading ? (
                <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                  Loading notifications...
                </p>
              ) : notifications.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                  No notifications yet.
                </p>
              ) : filteredNotifications.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                  No notifications in this category.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {filteredNotifications.map((notification) => {
                    const isUnread = isUnreadForBadge(notification);
                    const title = getNotificationTitle(notification);

                    return (
                      <li
                        key={notification.id}
                        className={cn(
                          "flex items-start transition-colors",
                          isUnread ? "bg-muted/40" : "bg-transparent",
                        )}
                      >
                        <button
                          type="button"
                          data-severity={notification.severity}
                          onClick={() => handleSelect(notification)}
                          className="min-w-0 flex-1 px-4 py-3 text-left hover:bg-muted"
                        >
                          <div className="flex items-start gap-2">
                            <span
                              aria-hidden="true"
                              className={cn(
                                "mt-1.5 size-2 shrink-0 rounded-full",
                                isUnread ? "bg-primary" : "bg-transparent",
                              )}
                            />

                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <p
                                  className={cn(
                                    "text-sm text-foreground",
                                    isUnread
                                      ? "font-semibold"
                                      : "font-medium",
                                  )}
                                >
                                  {isUnread && (
                                    <span className="sr-only">Unread: </span>
                                  )}
                                  {title}
                                </p>

                                <span className="shrink-0 text-[10px] text-muted-foreground">
                                  {formatNotificationTime(
                                    notification.createdAtUtc,
                                  )}
                                </span>
                              </div>

                              <p className="mt-1 text-xs text-muted-foreground">
                                {getNotificationMessage(notification)}
                              </p>

                              {notification.severity === "Audit" && (
                                <span className="mt-1.5 inline-block rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                  Audit
                                </span>
                              )}
                            </div>
                          </div>
                        </button>

                        {!notification.isRead && (
                          <button
                            type="button"
                            aria-label={`Mark "${title}" as read`}
                            title="Mark as read"
                            onClick={() =>
                              void markAsRead(notification.id).catch(
                                () => undefined,
                              )
                            }
                            className="mr-3 mt-3 rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                          >
                            <Check size={14} />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              {hasMore && (
                <div className="border-t border-border p-2">
                  <button
                    type="button"
                    disabled={isFetchingMore}
                    onClick={loadMore}
                    className="w-full rounded-md px-3 py-2 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isFetchingMore ? "Loading..." : "Load more"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
