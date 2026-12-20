import { afterEach, describe, expect, it, vi } from "vitest";
import { getNotificationHubClient } from "@/features/notifications/api/notification-hub";

const mocks = vi.hoisted(() => ({
  build: vi.fn(),
  withUrl: vi.fn(),
}));

vi.mock("@microsoft/signalr", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@microsoft/signalr")>();
  return {
    ...actual,
    HubConnectionBuilder: class {
      withUrl(url: string, options: unknown) {
        mocks.withUrl(url, options);
        return this;
      }
      withAutomaticReconnect() {
        return this;
      }
      configureLogging() {
        return this;
      }
      build() {
        return mocks.build();
      }
    },
  };
});

function connection(start: () => Promise<void> = () => Promise.resolve()) {
  return {
    state: "Disconnected",
    on: vi.fn(),
    onreconnecting: vi.fn(),
    onreconnected: vi.fn(),
    onclose: vi.fn(),
    start: vi.fn(start),
    stop: vi.fn().mockResolvedValue(undefined),
  };
}

afterEach(async () => {
  await getNotificationHubClient().stop();
  vi.resetAllMocks();
  vi.useRealTimers();
});

describe("notification hub", () => {
  it("negotiates cross-origin with the session bearer token and credentials disabled", async () => {
    mocks.build.mockReturnValue(connection());

    await getNotificationHubClient().start("session-token");

    expect(mocks.withUrl).toHaveBeenCalledWith(
      expect.stringMatching(/\/hubs\/notifications$/),
      { withCredentials: false, accessTokenFactory: expect.any(Function) },
    );
    expect(mocks.withUrl.mock.calls[0][1].accessTokenFactory()).toBe("session-token");
  });

  it("notifies subscribers when a failed start recovers and forwards read-state changes", async () => {
    vi.useFakeTimers();
    const recovered = connection();
    mocks.build
      .mockReturnValueOnce(connection(() => Promise.reject(new Error("offline"))))
      .mockReturnValueOnce(recovered);
    const client = getNotificationHubClient();
    const onConnected = vi.fn();
    const onReadStateChanged = vi.fn();
    const unsubscribe = client.subscribe({ onNotification: vi.fn(), onConnected, onReadStateChanged });

    try {
      await client.start("session-token");
      expect(client.getStatus()).toBe("failed");
      expect(onConnected).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(5_000);
      expect(client.getStatus()).toBe("connected");
      expect(onConnected).toHaveBeenCalledOnce();

      const readStateHandler = recovered.on.mock.calls.find(
        ([method]) => method === "NotificationReadStateChanged",
      )?.[1];
      expect(readStateHandler).toEqual(expect.any(Function));
      readStateHandler();
      expect(onReadStateChanged).toHaveBeenCalledOnce();
    } finally {
      unsubscribe();
    }
  });
});
