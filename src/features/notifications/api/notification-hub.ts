import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
  type HubConnection,
} from "@microsoft/signalr";
import { API_BASE_URL } from "@/services/api-client";
import { readAuthSession } from "@/features/auth/api/auth-storage";
import type { NotificationItem } from "@/features/notifications/types/notification";

/** Must match SignalRNotificationRealtimePublisher.ReceiveNotificationMethod. */
export const RECEIVE_NOTIFICATION_METHOD = "ReceiveNotification";

const HUB_PATH = "/hubs/notifications";
const RECONNECT_DELAYS = [0, 2_000, 5_000, 10_000, 30_000];
const INITIAL_RETRY_MS = 5_000;

export type NotificationHubListener = {
  onNotification: (notification: NotificationItem) => void;
  onReconnected?: () => void;
};

/**
 * One shared SignalR connection per authenticated session.
 *
 * Operations are serialized through a promise queue so React StrictMode's
 * mount/unmount/mount cycle cannot leave a dangling connection behind.
 */
class NotificationHubClient {
  private connection: HubConnection | null = null;
  private desiredToken: string | null = null;
  private readonly listeners = new Set<NotificationHubListener>();
  private queue: Promise<void> = Promise.resolve();
  private retryTimer: number | null = null;

  subscribe(listener: NotificationHubListener): () => void {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  start(accessToken: string): Promise<void> {
    this.queue = this.queue
      .then(() => this.startCore(accessToken))
      .catch(() => undefined);
    return this.queue;
  }

  stop(): Promise<void> {
    this.queue = this.queue
      .then(() => this.stopCore())
      .catch(() => undefined);
    return this.queue;
  }

  private async startCore(accessToken: string) {
    const existing = this.connection;

    if (
      existing &&
      this.desiredToken === accessToken &&
      (existing.state === HubConnectionState.Connected ||
        existing.state === HubConnectionState.Connecting ||
        existing.state === HubConnectionState.Reconnecting)
    ) {
      return;
    }

    if (existing) {
      await this.stopCore();
    }

    this.desiredToken = accessToken;

    const connection = new HubConnectionBuilder()
      .withUrl(`${API_BASE_URL}${HUB_PATH}`, {
        accessTokenFactory: () =>
          readAuthSession()?.accessToken ?? accessToken,
      })
      .withAutomaticReconnect(RECONNECT_DELAYS)
      .configureLogging(LogLevel.Warning)
      .build();

    connection.on(
      RECEIVE_NOTIFICATION_METHOD,
      (notification: NotificationItem) => {
        for (const listener of [...this.listeners]) {
          try {
            listener.onNotification(notification);
          } catch {
            // A failing listener must not break other subscribers.
          }
        }
      },
    );

    connection.onreconnected(() => {
      for (const listener of [...this.listeners]) {
        try {
          listener.onReconnected?.();
        } catch {
          // Reconnect hydration is best effort.
        }
      }
    });

    this.connection = connection;

    try {
      await connection.start();
    } catch {
      if (this.connection === connection) {
        this.connection = null;
      }

      void connection.stop().catch(() => undefined);

      if (this.desiredToken === accessToken) {
        this.scheduleRetry(accessToken);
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

  private async stopCore() {
    this.desiredToken = null;

    if (this.retryTimer !== null) {
      window.clearTimeout(this.retryTimer);
      this.retryTimer = null;
    }

    const connection = this.connection;
    this.connection = null;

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
