import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  addRequisitionItem,
  createRequisition,
  getRequisition,
  getRequisitions,
} from "@/features/requisitions/api/requisition-api";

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

describe("requisition API contract", () => {
  it("loads requisitions and a single requisition", async () => {
    await getRequisitions();

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/requisitions`,
      method: "GET",
      body: undefined,
    });

    await getRequisition("requisition-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/requisitions/requisition-1`,
      method: "GET",
      body: undefined,
    });
  });

  it("does not send a requester identifier because the backend uses the token", async () => {
    await createRequisition({
      departmentId: "dept-1",
      fiscalYearId: "fy-1",
      purpose: "Laboratory supplies",
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/requisitions`,
      method: "POST",
      body: {
        departmentId: "dept-1",
        fiscalYearId: "fy-1",
        purpose: "Laboratory supplies",
      },
    });
  });

  it("sends the optional received-by employee when supplied", async () => {
    await createRequisition({
      departmentId: "dept-1",
      fiscalYearId: "fy-1",
      purpose: "Laboratory supplies",
      receivedByEmployeeId: "employee-2",
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/requisitions`,
      method: "POST",
      body: {
        departmentId: "dept-1",
        fiscalYearId: "fy-1",
        purpose: "Laboratory supplies",
        receivedByEmployeeId: "employee-2",
      },
    });
  });

  it("adds an item against the exact approved PPMP item", async () => {
    await addRequisitionItem("requisition-1", {
      ppmpItemId: "ppmp-item-1",
      inventoryItemId: "item-1",
      quantityRequested: 4,
      notes: "For the laboratory",
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/requisitions/requisition-1/items`,
      method: "POST",
      body: {
        ppmpItemId: "ppmp-item-1",
        inventoryItemId: "item-1",
        quantityRequested: 4,
        notes: "For the laboratory",
      },
    });
  });
});
