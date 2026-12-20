import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import NotificationProvider from "@/features/notifications/hooks/NotificationProvider";
import { useNotificationCenter } from "@/features/notifications/hooks/use-notification-center";
import { notificationsHistoryQueryKey } from "@/features/notifications/api/notifications-api";
import type {
  NotificationConnectionStatus,
  NotificationItem,
  NotificationPage,
} from "@/features/notifications/types/notification";

const testState = vi.hoisted(() => ({
  auth: {
    isAuthenticated: true,
    accessToken: "token-1",
  } as {
    isAuthenticated: boolean;
    accessToken: string | null;
  },
}));

const apiMocks = vi.hoisted(() => ({
  getNotificationHistory: vi.fn(),
  getUnreadNotificationCount: vi.fn(),
  markNotificationRead: vi.fn(),
  markAllNotificationsRead: vi.fn(),
  markNotificationsReadByRoute: vi.fn(),
}));

type HubListener = {
  onNotification: (notification: NotificationItem) => void;
  onReconnected?: () => void;
  onStatusChange?: (status: NotificationConnectionStatus) => void;
};

const hubMock = vi.hoisted(() => {
  const listeners = new Set<HubListener>();
  const client = {
    subscribe: vi.fn((listener: HubListener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    }),
    start: vi.fn(),
    stop: vi.fn(),
    getStatus: vi.fn(),
    emitNotification(notification: NotificationItem) {
      for (const listener of [...listeners]) {
        listener.onNotification(notification);
      }
    },
    emitReconnected() {
      for (const listener of [...listeners]) {
        listener.onReconnected?.();
      }
    },
    emitStatus(status: NotificationConnectionStatus) {
      for (const listener of [...listeners]) {
        listener.onStatusChange?.(status);
      }
    },
    listeners,
  };

  return { client };
});

vi.mock("@/features/auth/hooks/use-auth", () => ({
  useAuth: () => testState.auth,
}));

vi.mock(
  "@/features/notifications/api/notifications-api",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("@/features/notifications/api/notifications-api")
      >();
    return { ...actual, ...apiMocks };
  },
);

vi.mock("@/features/notifications/api/notification-hub", () => ({
  getNotificationHubClient: () => hubMock.client,
}));

const firstNotification: NotificationItem = {
  id: "n-1",
  type: "InventoryLowStock",
  severity: "Standard",
  title: "Low stock warning",
  message: "Inventory item ITEM-001 is low on stock.",
  route: "/inventory/stock",
  isRead: false,
  createdAtUtc: "2026-12-20T05:00:00Z",
  readAtUtc: null,
};

const incomingCritical: NotificationItem = {
  id: "n-2",
  type: "InventoryOutOfStock",
  severity: "Critical",
  title: "Out of stock warning",
  message: "Inventory item ITEM-001 is out of stock.",
  route: "/inventory/stock",
  isRead: false,
  createdAtUtc: "2026-12-20T05:05:00Z",
  readAtUtc: null,
};

function page(
  items: NotificationItem[],
  overrides: Partial<NotificationPage> = {},
): NotificationPage {
  return {
    items,
    page: 1,
    pageSize: 20,
    totalCount: items.length,
    unreadCount: items.filter((item) => !item.isRead).length,
    ...overrides,
  };
}

function Probe() {
  const center = useNotificationCenter();

  return (
    <div>
      <span data-testid="unread">{center.unreadCount}</span>
      <span data-testid="notification-count">
        {center.notifications.length}
      </span>
      <span data-testid="connection-status">{center.connectionStatus}</span>
      <span data-testid="toast-count">{center.toasts.length}</span>
      <span data-testid="online">{String(center.isOnline)}</span>
      <span data-testid="has-more">{String(center.hasMore)}</span>
      <span data-testid="error">{center.errorMessage ?? ""}</span>
      <button type="button" onClick={() => void center.markAsRead("n-1")}>
        mark-one
      </button>
      <button type="button" onClick={() => void center.markAllAsRead()}>
        mark-all
      </button>
      <button type="button" onClick={center.loadMore}>
        load-more
      </button>
      <button type="button" onClick={center.refetch}>
        refetch
      </button>
      <button type="button" onClick={center.retryConnection}>
        retry-connection
      </button>
    </div>
  );
}

function renderProvider() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  const tree = () => (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/inventory/stock"]}>
        <NotificationProvider>
          <Probe />
        </NotificationProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );

  const result = render(tree());

  return {
    ...result,
    queryClient,
    rerenderProvider: () => result.rerender(tree()),
  };
}

async function waitForLoaded(count = 1) {
  await waitFor(() => {
    expect(screen.getByTestId("notification-count").textContent).toBe(
      String(count),
    );
  });
}

beforeEach(() => {
  testState.auth = { isAuthenticated: true, accessToken: "token-1" };
  hubMock.client.listeners.clear();
  hubMock.client.subscribe.mockClear();
  hubMock.client.start.mockReset().mockResolvedValue(undefined);
  hubMock.client.stop.mockReset().mockResolvedValue(undefined);
  hubMock.client.getStatus.mockReset().mockReturnValue("connected");

  apiMocks.getNotificationHistory
    .mockReset()
    .mockResolvedValue(page([firstNotification]));
  apiMocks.getUnreadNotificationCount
    .mockReset()
    .mockResolvedValue({ count: 1 });
  apiMocks.markNotificationRead.mockReset().mockResolvedValue(undefined);
  apiMocks.markAllNotificationsRead
    .mockReset()
    .mockResolvedValue({ updatedCount: 1 });
  apiMocks.markNotificationsReadByRoute
    .mockReset()
    .mockResolvedValue({ updatedCount: 0 });
});

describe("NotificationProvider lifecycle", () => {
  it("loads history through the shared hub and auto-marks the opened route", async () => {
    renderProvider();

    await waitForLoaded();
    expect(screen.getByTestId("unread").textContent).toBe("1");
    expect(apiMocks.getNotificationHistory).toHaveBeenCalledWith({
      page: 1,
      pageSize: 20,
    });
    expect(apiMocks.getUnreadNotificationCount).toHaveBeenCalledTimes(1);
    expect(hubMock.client.subscribe).toHaveBeenCalledTimes(1);
    expect(hubMock.client.start).toHaveBeenCalledWith("token-1");

    await waitFor(() => {
      expect(apiMocks.markNotificationsReadByRoute).toHaveBeenCalledWith(
        "/inventory/stock",
      );
    });
  });

  it("receives a real-time notification, prevents duplicates and shows a critical toast", async () => {
    apiMocks.getNotificationHistory
      .mockReset()
      .mockResolvedValueOnce(page([firstNotification]))
      .mockResolvedValue(
        page([firstNotification, incomingCritical], {
          totalCount: 2,
          unreadCount: 2,
        }),
      );
    apiMocks.getUnreadNotificationCount
      .mockReset()
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValue({ count: 2 });

    renderProvider();
    await waitForLoaded();

    act(() => {
      hubMock.client.emitNotification(incomingCritical);
      hubMock.client.emitNotification(incomingCritical);
    });

    await waitForLoaded(2);
    expect(screen.getByTestId("unread").textContent).toBe("2");
    expect(screen.getByTestId("toast-count").textContent).toBe("1");
    expect(screen.getByTestId("notification-toast").textContent).toContain(
      "Out of stock warning",
    );
  });

  it("refreshes state after marking one or all notifications read", async () => {
    renderProvider();
    await waitForLoaded();

    const initialHistoryCalls =
      apiMocks.getNotificationHistory.mock.calls.length;

    fireEvent.click(screen.getByRole("button", { name: "mark-one" }));

    await waitFor(() => {
      expect(apiMocks.markNotificationRead).toHaveBeenCalledWith("n-1");
    });
    await waitFor(() => {
      expect(apiMocks.getNotificationHistory.mock.calls.length).toBeGreaterThan(
        initialHistoryCalls,
      );
    });

    const callsBeforeMarkAll =
      apiMocks.getNotificationHistory.mock.calls.length;

    fireEvent.click(screen.getByRole("button", { name: "mark-all" }));

    await waitFor(() => {
      expect(apiMocks.markAllNotificationsRead).toHaveBeenCalledTimes(1);
    });
    await waitFor(() => {
      expect(apiMocks.getNotificationHistory.mock.calls.length).toBeGreaterThan(
        callsBeforeMarkAll,
      );
    });
  });

  it("loads the next page when more notifications exist", async () => {
    apiMocks.getNotificationHistory
      .mockReset()
      .mockResolvedValueOnce(
        page([firstNotification], { totalCount: 45, unreadCount: 1 }),
      )
      .mockResolvedValueOnce(
        page([incomingCritical], {
          page: 2,
          totalCount: 45,
          unreadCount: 2,
        }),
      );

    renderProvider();
    await waitForLoaded();
    expect(screen.getByTestId("has-more").textContent).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "load-more" }));

    await waitFor(() => {
      expect(apiMocks.getNotificationHistory).toHaveBeenCalledWith({
        page: 2,
        pageSize: 20,
      });
    });
    await waitForLoaded(2);
  });

  it("handles reconnect, reconnecting and failed SignalR states", async () => {
    renderProvider();
    await waitForLoaded();

    const callsBeforeReconnect =
      apiMocks.getNotificationHistory.mock.calls.length;

    act(() => {
      hubMock.client.emitStatus("reconnecting");
    });
    expect(screen.getByTestId("connection-status").textContent).toBe(
      "reconnecting",
    );

    act(() => {
      hubMock.client.emitStatus("connected");
      hubMock.client.emitReconnected();
    });

    expect(screen.getByTestId("connection-status").textContent).toBe(
      "connected",
    );
    await waitFor(() => {
      expect(apiMocks.getNotificationHistory.mock.calls.length).toBeGreaterThan(
        callsBeforeReconnect,
      );
    });

    act(() => {
      hubMock.client.emitStatus("failed");
    });
    expect(screen.getByTestId("connection-status").textContent).toBe("failed");

    fireEvent.click(screen.getByRole("button", { name: "retry-connection" }));
    expect(hubMock.client.start).toHaveBeenCalledTimes(2);
  });

  it("tracks browser online and offline transitions", async () => {
    renderProvider();
    await waitForLoaded();

    const callsBeforeOnline =
      apiMocks.getNotificationHistory.mock.calls.length;

    act(() => {
      window.dispatchEvent(new Event("offline"));
    });
    expect(screen.getByTestId("online").textContent).toBe("false");

    act(() => {
      window.dispatchEvent(new Event("online"));
    });
    expect(screen.getByTestId("online").textContent).toBe("true");
    expect(hubMock.client.start).toHaveBeenCalledTimes(2);
    await waitFor(() => {
      expect(apiMocks.getNotificationHistory.mock.calls.length).toBeGreaterThan(
        callsBeforeOnline,
      );
    });
  });

  it("clears notification state and stops the hub after logout", async () => {
    const { queryClient, rerenderProvider } = renderProvider();
    await waitForLoaded();

    act(() => {
      hubMock.client.emitNotification(incomingCritical);
    });
    await waitFor(() => {
      expect(screen.getByTestId("toast-count").textContent).toBe("1");
    });

    testState.auth = { isAuthenticated: false, accessToken: null };
    rerenderProvider();

    await waitFor(() => {
      expect(screen.getByTestId("notification-count").textContent).toBe("0");
    });
    expect(screen.getByTestId("unread").textContent).toBe("0");
    expect(screen.getByTestId("toast-count").textContent).toBe("0");
    expect(screen.getByTestId("connection-status").textContent).toBe("idle");
    expect(hubMock.client.stop).toHaveBeenCalled();
    expect(queryClient.getQueryData(notificationsHistoryQueryKey)).toBeUndefined();
  });
});
