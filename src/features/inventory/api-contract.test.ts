import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  adjustInventoryStock,
  createInventoryStock,
  getInventoryLocationStockBalances,
  getInventoryLocationStockSummary,
  getInventoryLocationStockTransactions,
  getInventoryStockCard,
  getStorageLocations,
  issueInventoryStock,
  receiveInventoryStock,
  transferInventoryStock,
  updateInventoryItem,
} from "@/features/inventory/api/inventory-api";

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

describe("inventory stock API contract", () => {
  it("creates stock with quantity, reorder level, location, and remarks", async () => {
    await createInventoryStock({
      inventoryItemId: "item-1",
      storageLocationId: "loc-1",
      quantityOnHand: 50,
      reorderLevel: 10,
      remarks: "Initial count",
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/inventory/stock`,
      method: "POST",
      body: {
        inventoryItemId: "item-1",
        storageLocationId: "loc-1",
        quantityOnHand: 50,
        reorderLevel: 10,
        remarks: "Initial count",
      },
    });
  });

  it("receives stock at a location with the required reference", async () => {
    await receiveInventoryStock({
      inventoryItemId: "item-1",
      storageLocationId: "loc-1",
      quantity: 5,
      referenceNumber: "RR-2026-0001",
      remarks: null,
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/inventory/location-stock/receive`,
      method: "POST",
      body: {
        inventoryItemId: "item-1",
        storageLocationId: "loc-1",
        quantity: 5,
        referenceNumber: "RR-2026-0001",
        remarks: null,
      },
    });
  });

  it("issues stock at a location with optional reference and remarks", async () => {
    await issueInventoryStock({
      inventoryItemId: "item-1",
      storageLocationId: "loc-1",
      quantity: 3,
      referenceNumber: null,
      remarks: "Issued to laboratory",
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/inventory/location-stock/issue`,
      method: "POST",
      body: {
        inventoryItemId: "item-1",
        storageLocationId: "loc-1",
        quantity: 3,
        referenceNumber: null,
        remarks: "Issued to laboratory",
      },
    });
  });

  it("adjusts the location balance and sends required remarks", async () => {
    await adjustInventoryStock({
      inventoryItemId: "item-1",
      storageLocationId: "loc-1",
      newQuantity: 12,
      remarks: "Physical count",
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/inventory/location-stock/adjust`,
      method: "POST",
      body: {
        inventoryItemId: "item-1",
        storageLocationId: "loc-1",
        newQuantity: 12,
        remarks: "Physical count",
      },
    });
  });

  it("transfers stock between locations with the required reference", async () => {
    await transferInventoryStock({
      inventoryItemId: "item-1",
      sourceStorageLocationId: "loc-1",
      destinationStorageLocationId: "loc-2",
      quantity: 2,
      referenceNumber: "TR-2026-0001",
      remarks: null,
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/inventory/location-stock/transfer`,
      method: "POST",
      body: {
        inventoryItemId: "item-1",
        sourceStorageLocationId: "loc-1",
        destinationStorageLocationId: "loc-2",
        quantity: 2,
        referenceNumber: "TR-2026-0001",
        remarks: null,
      },
    });
  });

  it("reads location balances, summary, and location transactions", async () => {
    await getInventoryLocationStockBalances("item-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/inventory/location-stock/item-1/locations`,
      method: "GET",
      body: undefined,
    });

    await getInventoryLocationStockSummary("item-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/inventory/location-stock/item-1/summary`,
      method: "GET",
      body: undefined,
    });

    await getInventoryLocationStockTransactions("item-1", "loc-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/inventory/location-stock/item-1/locations/loc-1/transactions`,
      method: "GET",
      body: undefined,
    });
  });

  it("loads the stock card with exactly one item identifier and paging", async () => {
    await getInventoryStockCard({
      inventoryItemId: "item-1",
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      page: 2,
      pageSize: 20,
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/inventory/stock-card?inventoryItemId=item-1&startDate=2026-01-01&endDate=2026-12-31&page=2&pageSize=20`,
      method: "GET",
      body: undefined,
    });

    await getInventoryStockCard({ stockNumber: "000123" });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/inventory/stock-card?stockNumber=000123`,
      method: "GET",
      body: undefined,
    });
  });

  it("loads storage locations with the optional warehouse filter", async () => {
    await getStorageLocations();

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/inventory/storage-locations`,
      method: "GET",
      body: undefined,
    });

    await getStorageLocations("warehouse-1");

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/inventory/storage-locations?warehouseId=warehouse-1`,
      method: "GET",
      body: undefined,
    });
  });

  it("sends the optional item code when updating an item", async () => {
    await updateInventoryItem("item-1", {
      itemCode: "NEW-CODE",
      name: "Flour",
      description: null,
      categoryId: "category-1",
      unitOfMeasureId: "unit-1",
      reorderLevel: 10,
    });

    expect(lastRequest()).toEqual({
      url: `${API_BASE_URL}/api/inventory/items/item-1`,
      method: "PUT",
      body: {
        itemCode: "NEW-CODE",
        name: "Flour",
        description: null,
        categoryId: "category-1",
        unitOfMeasureId: "unit-1",
        reorderLevel: 10,
      },
    });
  });
});
