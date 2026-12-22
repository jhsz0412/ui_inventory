import { apiRequest } from "@/services/api-client";
import type { InventoryItem } from "@/features/inventory/types/inventory-item";
import type { InventoryCategory } from "@/features/inventory/types/inventory-category";
import type { UnitOfMeasure } from "@/features/inventory/types/unit-of-measure";
import type { Warehouse } from "@/features/inventory/types/warehouse";
import type { StorageLocation } from "@/features/inventory/types/storage-location";
import type {
  InventoryLocationStockBalance,
  InventoryLocationStockSummary,
  InventoryStockBalance,
  InventoryStockBalanceSummary,
  InventoryStockCard,
  InventoryStockStatus,
  InventoryStockTransaction,
} from "@/features/inventory/types/inventory-stock";

export function getInventoryItems() {
  return apiRequest<InventoryItem[]>("/api/inventory/items");
}

export function getInventoryItem(id: string) {
  return apiRequest<InventoryItem>(`/api/inventory/items/${id}`);
}

export function getInventoryCategories() {
  return apiRequest<InventoryCategory[]>("/api/inventory/categories");
}

export type CreateInventoryCategoryRequest = {
  code: string;
  name: string;
  description: string | null;
};

export type UpdateInventoryCategoryRequest = {
  name: string;
  description: string | null;
};

export function getInventoryCategory(id: string) {
  return apiRequest<InventoryCategory>(`/api/inventory/categories/${id}`);
}

export function createInventoryCategory(
  request: CreateInventoryCategoryRequest,
) {
  return apiRequest<InventoryCategory>("/api/inventory/categories", {
    method: "POST",
    body: request,
  });
}

export function updateInventoryCategory(
  id: string,
  request: UpdateInventoryCategoryRequest,
) {
  return apiRequest<InventoryCategory>(`/api/inventory/categories/${id}`, {
    method: "PUT",
    body: request,
  });
}

export function deleteInventoryCategory(id: string) {
  return apiRequest<void>(`/api/inventory/categories/${id}`, {
    method: "DELETE",
  });
}

export function getUnitsOfMeasure() {
  return apiRequest<UnitOfMeasure[]>("/api/inventory/units-of-measure");
}

export type CreateUnitOfMeasureRequest = {
  code: string;
  name: string;
};

export type UpdateUnitOfMeasureRequest = {
  name: string;
};

export function getUnitOfMeasure(id: string) {
  return apiRequest<UnitOfMeasure>(`/api/inventory/units-of-measure/${id}`);
}

export function createUnitOfMeasure(request: CreateUnitOfMeasureRequest) {
  return apiRequest<UnitOfMeasure>("/api/inventory/units-of-measure", {
    method: "POST",
    body: request,
  });
}

export function updateUnitOfMeasure(
  id: string,
  request: UpdateUnitOfMeasureRequest,
) {
  return apiRequest<UnitOfMeasure>(`/api/inventory/units-of-measure/${id}`, {
    method: "PUT",
    body: request,
  });
}

export function deleteUnitOfMeasure(id: string) {
  return apiRequest<void>(`/api/inventory/units-of-measure/${id}`, {
    method: "DELETE",
  });
}

export type CreateInventoryItemRequest = {
  itemCode: string;
  name: string;
  categoryId: string;
  unitOfMeasureId: string;
  description: string | null;
  reorderLevel: number;
};

export function createInventoryItem(request: CreateInventoryItemRequest) {
  return apiRequest<InventoryItem>("/api/inventory/items", {
    method: "POST",
    body: request,
  });
}

export type UpdateInventoryItemRequest = {
  name: string;
  description: string | null;
  categoryId: string;
  unitOfMeasureId: string;
  reorderLevel: number;
  /**
   * The backend accepts an optional item code change; omitting it leaves the
   * current code untouched.
   */
  itemCode?: string | null;
};

export function updateInventoryItem(
  id: string,
  request: UpdateInventoryItemRequest,
) {
  return apiRequest<InventoryItem>(`/api/inventory/items/${id}`, {
    method: "PUT",
    body: request,
  });
}

export function deleteInventoryItem(id: string) {
  return apiRequest<void>(`/api/inventory/items/${id}`, {
    method: "DELETE",
  });
}

export function restoreInventoryItem(id: string) {
  return apiRequest<void>(`/api/inventory/items/${id}/restore`, {
    method: "PUT",
  });
}

export function permanentlyDeleteInventoryItem(id: string) {
  return apiRequest<void>(`/api/inventory/items/${id}/permanent`, {
    method: "DELETE",
  });
}

export type CreateWarehouseRequest = {
  code: string;
  name: string;
  description: string | null;
};

export type UpdateWarehouseRequest = {
  name: string;
  description: string | null;
};

export type SetWarehouseStatusRequest = {
  isActive: boolean;
};

export function getWarehouses() {
  return apiRequest<Warehouse[]>("/api/inventory/warehouses");
}

export function getWarehouse(id: string) {
  return apiRequest<Warehouse>(`/api/inventory/warehouses/${id}`);
}

export function createWarehouse(request: CreateWarehouseRequest) {
  return apiRequest<Warehouse>("/api/inventory/warehouses", {
    method: "POST",
    body: request,
  });
}

export function updateWarehouse(
  id: string,
  request: UpdateWarehouseRequest,
) {
  return apiRequest<Warehouse>(`/api/inventory/warehouses/${id}`, {
    method: "PUT",
    body: request,
  });
}

export function setWarehouseStatus(
  id: string,
  request: SetWarehouseStatusRequest,
) {
  return apiRequest<Warehouse>(`/api/inventory/warehouses/${id}/status`, {
    method: "PATCH",
    body: request,
  });
}

export function deleteWarehouse(id: string) {
  return apiRequest<void>(`/api/inventory/warehouses/${id}`, {
    method: "DELETE",
  });
}

export type CreateStorageLocationRequest = {
  warehouseId: string;
  code: string;
  name: string;
  description: string | null;
};

export type UpdateStorageLocationRequest = {
  name: string;
  description: string | null;
};

export type SetStorageLocationStatusRequest = {
  isActive: boolean;
};

export function getStorageLocations(warehouseId?: string) {
  const query = warehouseId
    ? `?warehouseId=${encodeURIComponent(warehouseId)}`
    : "";

  return apiRequest<StorageLocation[]>(
    `/api/inventory/storage-locations${query}`,
  );
}

export function getStorageLocationsByWarehouse(warehouseId: string) {
  return getStorageLocations(warehouseId);
}

/**
 * The collection endpoint accepts an optional warehouse filter, so a single
 * request replaces the previous per-warehouse fan-out.
 */
export function getAllStorageLocations() {
  return getStorageLocations();
}

export function getStorageLocation(id: string) {
  return apiRequest<StorageLocation>(
    `/api/inventory/storage-locations/${id}`,
  );
}

export function createStorageLocation(
  request: CreateStorageLocationRequest,
) {
  return apiRequest<StorageLocation>("/api/inventory/storage-locations", {
    method: "POST",
    body: request,
  });
}

export function updateStorageLocation(
  id: string,
  request: UpdateStorageLocationRequest,
) {
  return apiRequest<StorageLocation>(
    `/api/inventory/storage-locations/${id}`,
    {
      method: "PUT",
      body: request,
    },
  );
}

export function setStorageLocationStatus(
  id: string,
  request: SetStorageLocationStatusRequest,
) {
  return apiRequest<StorageLocation>(
    `/api/inventory/storage-locations/${id}/status`,
    {
      method: "PATCH",
      body: request,
    },
  );
}

export function deleteStorageLocation(id: string) {
  return apiRequest<void>(`/api/inventory/storage-locations/${id}`, {
    method: "DELETE",
  });
}

type InventoryStockSummariesParams = {
  inventoryItemId?: string;
  status?: InventoryStockStatus;
};

export function getInventoryStockSummaries(
  params: InventoryStockSummariesParams = {},
) {
  const searchParams = new URLSearchParams();

  if (params.inventoryItemId) {
    searchParams.set("inventoryItemId", params.inventoryItemId);
  }

  if (params.status) {
    searchParams.set("status", params.status);
  }

  const query = searchParams.toString();

  return apiRequest<InventoryStockBalanceSummary[]>(
    `/api/inventory/stock${query ? `?${query}` : ""}`,
  );
}

/** Looks up a stock record by its six-digit stock number barcode. */
export function getInventoryStockByBarcode(barcode: string) {
  return apiRequest<InventoryStockBalanceSummary>(
    `/api/inventory/stock/by-barcode/${encodeURIComponent(barcode.trim())}`,
  );
}

/** Aggregate balance across every storage location. */
export function getInventoryStockBalance(inventoryItemId: string) {
  return apiRequest<InventoryStockBalance>(
    `/api/inventory/stock/${inventoryItemId}`,
  );
}

/** Stock movements across every storage location. */
export function getInventoryStockTransactions(inventoryItemId: string) {
  return apiRequest<InventoryStockTransaction[]>(
    `/api/inventory/stock/${inventoryItemId}/transactions`,
  );
}

/**
 * Stock operations are location-aware on the backend. The aggregate
 * `/api/inventory/stock/{id}/...` endpoints also require a storage location,
 * so the frontend uses the canonical location-stock routes.
 */
export type CreateInventoryStockRequest = {
  inventoryItemId: string;
  storageLocationId: string;
  quantityOnHand: number;
  reorderLevel: number;
  remarks?: string | null;
};

export function createInventoryStock(request: CreateInventoryStockRequest) {
  return apiRequest<InventoryStockBalanceSummary>("/api/inventory/stock", {
    method: "POST",
    body: request,
  });
}

export type ReceiveInventoryStockRequest = {
  inventoryItemId: string;
  storageLocationId: string;
  quantity: number;
  referenceNumber: string;
  remarks?: string | null;
};

export function receiveInventoryStock(request: ReceiveInventoryStockRequest) {
  return apiRequest<InventoryLocationStockBalance>(
    "/api/inventory/location-stock/receive",
    {
      method: "POST",
      body: request,
    },
  );
}

export type IssueInventoryStockRequest = {
  inventoryItemId: string;
  storageLocationId: string;
  quantity: number;
  referenceNumber?: string | null;
  remarks?: string | null;
};

export function issueInventoryStock(request: IssueInventoryStockRequest) {
  return apiRequest<InventoryLocationStockBalance>(
    "/api/inventory/location-stock/issue",
    {
      method: "POST",
      body: request,
    },
  );
}

export type AdjustInventoryStockRequest = {
  inventoryItemId: string;
  storageLocationId: string;
  newQuantity: number;
  remarks: string;
};

export function adjustInventoryStock(request: AdjustInventoryStockRequest) {
  return apiRequest<InventoryLocationStockBalance>(
    "/api/inventory/location-stock/adjust",
    {
      method: "POST",
      body: request,
    },
  );
}

export type TransferInventoryStockRequest = {
  inventoryItemId: string;
  sourceStorageLocationId: string;
  destinationStorageLocationId: string;
  quantity: number;
  referenceNumber: string;
  remarks?: string | null;
};

export function transferInventoryStock(
  request: TransferInventoryStockRequest,
) {
  return apiRequest<void>("/api/inventory/location-stock/transfer", {
    method: "POST",
    body: request,
  });
}

export function getInventoryLocationStockBalances(inventoryItemId: string) {
  return apiRequest<InventoryLocationStockBalance[]>(
    `/api/inventory/location-stock/${inventoryItemId}/locations`,
  );
}

export function getInventoryLocationStockBalance(
  inventoryItemId: string,
  storageLocationId: string,
) {
  return apiRequest<InventoryLocationStockBalance>(
    `/api/inventory/location-stock/${inventoryItemId}/locations/${storageLocationId}`,
  );
}

export function getInventoryLocationStockSummary(inventoryItemId: string) {
  return apiRequest<InventoryLocationStockSummary>(
    `/api/inventory/location-stock/${inventoryItemId}/summary`,
  );
}

export function getInventoryLocationStockTransactions(
  inventoryItemId: string,
  storageLocationId: string,
) {
  return apiRequest<InventoryStockTransaction[]>(
    `/api/inventory/location-stock/${inventoryItemId}/locations/${storageLocationId}/transactions`,
  );
}

export type InventoryStockCardParams = {
  inventoryItemId?: string;
  stockNumber?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  pageSize?: number;
};

/**
 * The backend requires exactly one of `inventoryItemId` or `stockNumber`.
 */
export function getInventoryStockCard(
  params: InventoryStockCardParams,
) {
  const searchParams = new URLSearchParams();

  if (params.inventoryItemId) {
    searchParams.set("inventoryItemId", params.inventoryItemId);
  }

  if (params.stockNumber) {
    searchParams.set("stockNumber", params.stockNumber);
  }

  if (params.startDate) {
    searchParams.set("startDate", params.startDate);
  }

  if (params.endDate) {
    searchParams.set("endDate", params.endDate);
  }

  if (params.page !== undefined) {
    searchParams.set("page", String(params.page));
  }

  if (params.pageSize !== undefined) {
    searchParams.set("pageSize", String(params.pageSize));
  }

  const query = searchParams.toString();

  return apiRequest<InventoryStockCard>(
    `/api/inventory/stock-card${query ? `?${query}` : ""}`,
  );
}
