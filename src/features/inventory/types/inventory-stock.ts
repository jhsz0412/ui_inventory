export type InventoryStockStatus =
  | "InStock"
  | "LowStock"
  | "OutOfStock";

export type InventoryStockBalanceSummary = {
  inventoryItemId: string;
  itemCode: string;
  itemName: string;
  quantityOnHand: number;
  reorderLevel: number;
  isActive: boolean;
  lastUpdatedUtc: string | null;
  status: InventoryStockStatus;
};

export type InventoryStockBalance = {
  id: string;
  inventoryItemId: string;
  quantityOnHand: number;
  lastUpdatedUtc: string;
  rowVersion?: string;
};

export type InventoryStockTransactionType = 1 | 2 | 3;

export type InventoryStockTransaction = {
  id: string;
  inventoryItemId: string;
  transactionType: InventoryStockTransactionType;
  quantity: number;
  quantityBefore: number;
  quantityAfter: number;
  referenceNumber: string | null;
  remarks: string | null;
  createdAtUtc: string;
  storageLocationId: string | null;
};
