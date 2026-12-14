import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  cancelDelivery,
  createDelivery,
  dispatchDelivery,
  getDeliveries,
  getDelivery,
  markDeliveryReadyForDispatch,
} from "@/features/deliveries/api/delivery-api";

const API_BASE_URL = "http://localhost:5067";
const fetchMock = vi.fn<typeof fetch>();

function makeResponse(body: unknown = []): Response {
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

describe("delivery API contract", () => {
  it("lists and loads deliveries", async () => {
    await getDeliveries();

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/deliveries`,
      method: "GET",
      body: undefined,
    });

    await getDelivery("delivery-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/deliveries/delivery-1`,
      method: "GET",
      body: undefined,
    });
  });

  it("prepares a delivery with the preparing employee and locations", async () => {
    await createDelivery({
      requisitionId: "requisition-1",
      preparedByEmployeeId: "employee-1",
      remarks: null,
      items: [
        {
          inventoryItemId: "item-1",
          storageLocationId: "location-1",
          quantityPrepared: 2,
        },
      ],
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/deliveries`,
      method: "POST",
      body: {
        requisitionId: "requisition-1",
        preparedByEmployeeId: "employee-1",
        remarks: null,
        items: [
          {
            inventoryItemId: "item-1",
            storageLocationId: "location-1",
            quantityPrepared: 2,
          },
        ],
      },
    });
  });

  it("marks a delivery ready for dispatch with PATCH", async () => {
    await markDeliveryReadyForDispatch("delivery-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/deliveries/delivery-1/ready-for-dispatch`,
      method: "PATCH",
      body: undefined,
    });
  });

  it("sends the dispatching employee as a query parameter", async () => {
    await dispatchDelivery("delivery-1", "employee-9");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/deliveries/delivery-1/dispatch?dispatchedByEmployeeId=employee-9`,
      method: "PATCH",
      body: undefined,
    });
  });

  it("cancels a delivery with optional remarks", async () => {
    await cancelDelivery("delivery-1", null);

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/deliveries/delivery-1/cancel`,
      method: "PATCH",
      body: undefined,
    });

    await cancelDelivery("delivery-1", "Wrong storage location");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/deliveries/delivery-1/cancel?remarks=Wrong+storage+location`,
      method: "PATCH",
      body: undefined,
    });
  });
});
