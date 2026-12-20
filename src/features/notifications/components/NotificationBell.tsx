import { useState } from "react";
import { Bell, CheckCheck, Volume2, VolumeX } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useNotificationCenter } from "@/features/notifications/hooks/use-notification-center";
import {
  formatNotificationTime,
  getNotificationMessage,
  getNotificationTitle,
  getSafeNotificationRoute,
  isUnreadForBadge,
} from "@/features/notifications/utils/notification-utils";
import type { NotificationItem } from "@/features/notifications/types/notification";

export default function NotificationBell() {
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    isLoading,
    isFetchingMore,
    hasMore,
    loadMore,
    markAllAsRead,
    markAsRead,
    isMarkingAllRead,
    soundEnabled,
    toggleSound,
  } = useNotificationCenter();

  const [isOpen, setIsOpen] = useState(false);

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
            className="absolute -right-1.5 -top-1.5 flex min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-5 text-white"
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

            <div className="max-h-96 overflow-y-auto">
              {isLoading ? (
                <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                  Loading notifications...
                </p>
              ) : notifications.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                  No notifications yet.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {notifications.map((notification) => {
                    const isUnread = isUnreadForBadge(notification);

                    return (
                      <li key={notification.id}>
                        <button
                          type="button"
                          data-severity={notification.severity}
                          onClick={() => handleSelect(notification)}
                          className={cn(
                            "w-full px-4 py-3 text-left transition-colors hover:bg-muted",
                            isUnread ? "bg-muted/40" : "bg-transparent",
                          )}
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
                                  {getNotificationTitle(notification)}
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
