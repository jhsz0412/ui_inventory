import { beforeEach, describe, expect, it, vi } from "vitest";

import * as requisitionApi from "@/features/requisitions/api/requisition-api";
import {
  addRequisitionItem,
  addRequisitionItems,
  cancelRequisition,
  createIssuanceCorrection,
  createIssuanceReturn,
  createRequisition,
  createRequisitionIssuance,
  getIssuanceCorrections,
  getIssuanceReturns,
  getRequisition,
  getRequisitionIssuance,
  getRequisitionIssuances,
  getRequisitions,
  removeRequisitionItem,
  submitRequisition,
  updateRequisitionItem,
  updateRequisitionReceivedBy,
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

  it("adds several PPMP items in one bulk request", async () => {
    await addRequisitionItems("requisition-1", {
      items: [
        {
          ppmpItemId: "ppmp-item-1",
          inventoryItemId: "item-1",
          quantityRequested: 4,
          notes: "For the laboratory",
        },
        {
          ppmpItemId: "ppmp-item-2",
          inventoryItemId: "item-2",
          quantityRequested: 2,
          notes: null,
        },
      ],
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/requisitions/requisition-1/items/bulk`,
      method: "POST",
      body: {
        items: [
          {
            ppmpItemId: "ppmp-item-1",
            inventoryItemId: "item-1",
            quantityRequested: 4,
            notes: "For the laboratory",
          },
          {
            ppmpItemId: "ppmp-item-2",
            inventoryItemId: "item-2",
            quantityRequested: 2,
            notes: null,
          },
        ],
      },
    });
  });

  it("updates a requisition item in place", async () => {
    await updateRequisitionItem("requisition-1", "req-item-1", {
      quantityRequested: 6,
      notes: null,
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/requisitions/requisition-1/items/req-item-1`,
      method: "PUT",
      body: { quantityRequested: 6, notes: null },
    });
  });

  it("removes a requisition item", async () => {
    await removeRequisitionItem("requisition-1", "req-item-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/requisitions/requisition-1/items/req-item-1`,
      method: "DELETE",
      body: undefined,
    });
  });

  it("changes the designated receiving employee", async () => {
    await updateRequisitionReceivedBy("requisition-1", {
      receivedByEmployeeId: null,
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/requisitions/requisition-1/received-by`,
      method: "PUT",
      body: { receivedByEmployeeId: null },
    });
  });

  it("submits a requisition without a request body", async () => {
    await submitRequisition("requisition-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/requisitions/requisition-1/submit`,
      method: "POST",
      body: undefined,
    });
  });

  it("cancels a requisition without a request body", async () => {
    await cancelRequisition("requisition-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/requisitions/requisition-1/cancel`,
      method: "POST",
      body: undefined,
    });
  });

  it("never exposes the rejected direct fulfillment endpoint", () => {
    // POST /api/requisitions/{id}/fulfill always fails on the backend because
    // stock must leave a specific storage location through an issuance.
    expect(
      Object.keys(requisitionApi).some((name) =>
        /^fulfill/i.test(name),
      ),
    ).toBe(false);
  });
});

describe("warehouse issuance API contract", () => {
  it("creates an issuance with a client request id and storage locations", async () => {
    await createRequisitionIssuance("requisition-1", {
      requestId: "11111111-1111-4111-8111-111111111111",
      remarks: "First partial issuance",
      items: [
        {
          requisitionItemId: "req-item-1",
          storageLocationId: "location-1",
          quantityIssued: 4,
        },
      ],
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/requisitions/requisition-1/issuances`,
      method: "POST",
      body: {
        requestId: "11111111-1111-4111-8111-111111111111",
        remarks: "First partial issuance",
        items: [
          {
            requisitionItemId: "req-item-1",
            storageLocationId: "location-1",
            quantityIssued: 4,
          },
        ],
      },
    });
  });

  it("lists issuances for a requisition and loads one document", async () => {
    await getRequisitionIssuances("requisition-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/requisitions/requisition-1/issuances`,
      method: "GET",
      body: undefined,
    });

    await getRequisitionIssuance("issuance-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/issuances/issuance-1`,
      method: "GET",
      body: undefined,
    });
  });

  it("records a return against the issuance document", async () => {
    await createIssuanceReturn("issuance-1", {
      requestId: "22222222-2222-4222-8222-222222222222",
      remarks: "Damaged items returned",
      items: [
        {
          issuanceItemId: "issuance-item-1",
          storageLocationId: "location-1",
          quantityReturned: 2,
        },
      ],
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/issuances/issuance-1/returns`,
      method: "POST",
      body: {
        requestId: "22222222-2222-4222-8222-222222222222",
        remarks: "Damaged items returned",
        items: [
          {
            issuanceItemId: "issuance-item-1",
            storageLocationId: "location-1",
            quantityReturned: 2,
          },
        ],
      },
    });
  });

  it("lists the returns of an issuance document", async () => {
    await getIssuanceReturns("issuance-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/issuances/issuance-1/returns`,
      method: "GET",
      body: undefined,
    });
  });

  it("records a correction against the issuance document", async () => {
    await createIssuanceCorrection("issuance-1", {
      requestId: "33333333-3333-4333-8333-333333333333",
      remarks: "Miscounted at pickup",
      items: [
        { issuanceItemId: "issuance-item-1", correctedQuantity: 3 },
      ],
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/issuances/issuance-1/corrections`,
      method: "POST",
      body: {
        requestId: "33333333-3333-4333-8333-333333333333",
        remarks: "Miscounted at pickup",
        items: [{ issuanceItemId: "issuance-item-1", correctedQuantity: 3 }],
      },
    });
  });

  it("lists the corrections of an issuance document", async () => {
    await getIssuanceCorrections("issuance-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/issuances/issuance-1/corrections`,
      method: "GET",
      body: undefined,
    });
  });
});
