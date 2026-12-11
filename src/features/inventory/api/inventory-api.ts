import { apiRequest } from "@/services/api-client";
import type { InventoryItem } from "@/features/inventory/types/inventory-item";
import type { InventoryCategory } from "@/features/inventory/types/inventory-category";
import type { UnitOfMeasure } from "@/features/inventory/types/unit-of-measure";
import type { Warehouse } from "@/features/inventory/types/warehouse";
import type { StorageLocation } from "@/features/inventory/types/storage-location";
import type {
  InventoryStockBalance,
  InventoryStockBalanceSummary,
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

export function getStorageLocationsByWarehouse(warehouseId: string) {
  return apiRequest<StorageLocation[]>(
    `/api/inventory/storage-locations/warehouse/${warehouseId}`,
  );
}

/**
 * The backend currently exposes storage locations per warehouse only, so the
 * full collection is assembled from each warehouse. This keeps the page
 * functional without changing the API contract.
 */
export async function getAllStorageLocations() {
  const warehouses = await getWarehouses();

  if (warehouses.length === 0) {
    return [] as StorageLocation[];
  }

  const locationGroups = await Promise.all(
    warehouses.map((warehouse) =>
      getStorageLocationsByWarehouse(warehouse.id),
    ),
  );

  return locationGroups.flat();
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

export function getInventoryStockBalance(inventoryItemId: string) {
  return apiRequest<InventoryStockBalance>(
    `/api/inventory/stock/${inventoryItemId}`,
  );
}

export function receiveInventoryStock(
  inventoryItemId: string,
  quantity: number,
) {
  return apiRequest<InventoryStockBalance>(
    `/api/inventory/stock/${inventoryItemId}/receive`,
    {
      method: "POST",
      body: { quantity },
    },
  );
}

export function issueInventoryStock(
  inventoryItemId: string,
  quantity: number,
) {
  return apiRequest<InventoryStockBalance>(
    `/api/inventory/stock/${inventoryItemId}/issue`,
    {
      method: "POST",
      body: { quantity },
    },
  );
}

export type AdjustInventoryStockRequest = {
  newQuantity: number;
  remarks: string;
};

export function adjustInventoryStock(
  inventoryItemId: string,
  request: AdjustInventoryStockRequest,
) {
  return apiRequest<InventoryStockBalance>(
    `/api/inventory/stock/${inventoryItemId}/adjust`,
    {
      method: "POST",
      body: request,
    },
  );
}

export function getInventoryStockTransactions(inventoryItemId: string) {
  return apiRequest<InventoryStockTransaction[]>(
    `/api/inventory/stock/${inventoryItemId}/transactions`,
  );
}
