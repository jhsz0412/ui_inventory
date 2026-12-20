import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getNotificationHistory,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
  markNotificationsReadByRoute,
} from "@/features/notifications/api/notifications-api";

const API_BASE_URL = "http://localhost:5067";
const fetchMock = vi.fn<typeof fetch>();

function makeResponse(body: unknown = {}): Response {
  return {
    status: 200,
    ok: true,
    text: async () => JSON.stringify(body),
  } as Response;
}

function lastRequest() {
  const call = fetchMock.mock.calls.at(-1);
  expect(call).toBeDefined();

  const [url, init] = call as [RequestInfo | URL, RequestInit];

  return {
    url: String(url),
    method: init.method ?? "GET",
    body: init.body ? JSON.parse(String(init.body)) : undefined,
  };
}

beforeEach(() => {
  sessionStorage.clear();
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(makeResponse());
  vi.stubGlobal("fetch", fetchMock);
});

describe("notifications API contract", () => {
  it("reads paginated history with optional filters", async () => {
    await getNotificationHistory({ page: 2, pageSize: 20, unreadOnly: true });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/notifications?page=2&pageSize=20&unreadOnly=true`,
      method: "GET",
      body: undefined,
    });

    await getNotificationHistory();

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/notifications`,
      method: "GET",
      body: undefined,
    });
  });

  it("reads the unread badge count", async () => {
    await getUnreadNotificationCount();

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/notifications/unread-count`,
      method: "GET",
      body: undefined,
    });
  });

  it("marks one, all, or route-linked notifications as read", async () => {
    await markNotificationRead("notification-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/notifications/notification-1/read`,
      method: "POST",
      body: undefined,
    });

    await markAllNotificationsRead();

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/notifications/read-all`,
      method: "POST",
      body: undefined,
    });

    await markNotificationsReadByRoute("/planning/ppmps/ppmp-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/notifications/read-by-route`,
      method: "POST",
      body: { route: "/planning/ppmps/ppmp-1" },
    });
  });
});
