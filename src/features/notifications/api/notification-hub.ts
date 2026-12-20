import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
  type HubConnection,
} from "@microsoft/signalr";
import { API_BASE_URL } from "@/services/api-client";
import type {
  NotificationConnectionStatus,
  NotificationItem,
} from "@/features/notifications/types/notification";

/** Must match SignalRNotificationRealtimePublisher.ReceiveNotificationMethod. */
export const RECEIVE_NOTIFICATION_METHOD = "ReceiveNotification";
const NOTIFICATION_READ_STATE_CHANGED_METHOD = "NotificationReadStateChanged";

const HUB_PATH = "/hubs/notifications";
const RECONNECT_DELAYS = [0, 2_000, 5_000, 10_000, 30_000];
const INITIAL_RETRY_MS = 5_000;

export type NotificationHubListener = {
  onNotification: (notification: NotificationItem) => void;
  onConnected?: () => void;
  onReadStateChanged?: () => void;
  onStatusChange?: (status: NotificationConnectionStatus) => void;
};

/**
 * One shared SignalR connection per authenticated session.
 *
 * Operations are serialized through a promise queue so React StrictMode's
 * mount/unmount/mount cycle cannot leave a dangling connection behind.
 */
class NotificationHubClient {
  private connection: HubConnection | null = null;
  private connectionToken: string | null = null;
  private desiredToken: string | null = null;
  private status: NotificationConnectionStatus = "idle";
  private readonly listeners = new Set<NotificationHubListener>();
  private queue: Promise<void> = Promise.resolve();
  private retryTimer: number | null = null;

  getStatus(): NotificationConnectionStatus {
    return this.status;
  }

  subscribe(listener: NotificationHubListener): () => void {
    this.listeners.add(listener);
    listener.onStatusChange?.(this.status);

    return () => {
      this.listeners.delete(listener);
    };
  }

  start(accessToken: string): Promise<void> {
    this.desiredToken = accessToken;
    this.clearRetry();
    this.queue = this.queue
      .then(() => this.startCore(accessToken))
      .catch(() => undefined);
    return this.queue;
  }

  stop(): Promise<void> {
    this.desiredToken = null;
    this.clearRetry();
    this.queue = this.queue
      .then(() => this.stopCore())
      .catch(() => undefined);
    return this.queue;
  }

  private setStatus(status: NotificationConnectionStatus) {
    if (this.status === status) return;

    this.status = status;

    for (const listener of [...this.listeners]) {
      try {
        listener.onStatusChange?.(status);
      } catch {
        // A failing listener must not break the hub client.
      }
    }
  }

  private async startCore(accessToken: string) {
    if (this.desiredToken !== accessToken) return;

    const existing = this.connection;

    if (
      existing &&
      this.connectionToken === accessToken &&
      (existing.state === HubConnectionState.Connected ||
        existing.state === HubConnectionState.Connecting ||
        existing.state === HubConnectionState.Reconnecting)
    ) {
      return;
    }

    if (existing) {
      await this.stopCore();
      if (this.desiredToken !== accessToken) return;
    }

    this.setStatus("connecting");

    const connection = new HubConnectionBuilder()
      .withUrl(`${API_BASE_URL}${HUB_PATH}`, {
        accessTokenFactory: () => accessToken,
        // The API uses bearer tokens and its CORS policy excludes cookies.
        withCredentials: false,
      })
      .withAutomaticReconnect(RECONNECT_DELAYS)
      .configureLogging(LogLevel.Warning)
      .build();

    const isCurrent = () =>
      this.connection === connection && this.desiredToken === accessToken;

    const notifyConnected = () => {
      if (!isCurrent()) return;
      this.setStatus("connected");
      this.notifyListeners((listener) => listener.onConnected?.());
    };

    connection.on(RECEIVE_NOTIFICATION_METHOD, (notification: NotificationItem) => {
      if (isCurrent()) {
        this.notifyListeners((listener) => listener.onNotification(notification));
      }
    });

    connection.on(NOTIFICATION_READ_STATE_CHANGED_METHOD, () => {
      if (isCurrent()) {
        this.notifyListeners((listener) => listener.onReadStateChanged?.());
      }
    });

    connection.onreconnecting(() => {
      if (isCurrent()) {
        this.setStatus("reconnecting");
      }
    });

    connection.onreconnected(notifyConnected);

    connection.onclose(() => {
      if (!isCurrent()) return;

      this.setStatus("disconnected");
      this.scheduleRetry(accessToken);
    });

    this.connection = connection;
    this.connectionToken = accessToken;

    try {
      await connection.start();

      notifyConnected();
    } catch {
      if (isCurrent()) {
        this.setStatus("failed");
        this.scheduleRetry(accessToken);
      }
    }
  }

  private notifyListeners(notify: (listener: NotificationHubListener) => void) {
    for (const listener of [...this.listeners]) {
      try {
        notify(listener);
      } catch {
        // A failing listener must not break other subscribers.
      }
    }
  }

  private scheduleRetry(accessToken: string) {
    if (this.retryTimer !== null || this.desiredToken !== accessToken) {
      return;
    }

    this.retryTimer = window.setTimeout(() => {
      this.retryTimer = null;

      if (this.desiredToken !== accessToken) return;

      this.queue = this.queue
        .then(() => this.startCore(accessToken))
        .catch(() => undefined);
    }, INITIAL_RETRY_MS);
  }

  private clearRetry() {
    if (this.retryTimer !== null) {
      window.clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }
  }

  private async stopCore() {
    const connection = this.connection;
    this.connection = null;
    this.connectionToken = null;
    this.setStatus("idle");

    if (!connection) return;

    try {
      await connection.stop();
    } catch {
      // The connection is being discarded; stop failures are not actionable.
    }
  }
}

const notificationHubClient = new NotificationHubClient();

export function getNotificationHubClient(): NotificationHubClient {
  return notificationHubClient;
}
