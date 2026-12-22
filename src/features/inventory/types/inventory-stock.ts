export type InventoryStockStatus =
  | "InStock"
  | "LowStock"
  | "OutOfStock";

export type InventoryStockBalanceSummary = {
  inventoryItemId: string;
  itemCode: string;
  stockNumber: string;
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

export type InventoryLocationStockBalance = {
  id: string;
  inventoryItemId: string;
  storageLocationId: string;
  quantityOnHand: number;
  lastUpdatedUtc: string;
  rowVersion?: string;
};

export type InventoryLocationStockSummaryLocation = {
  storageLocationId: string;
  quantityOnHand: number;
};

export type InventoryLocationStockSummary = {
  inventoryItemId: string;
  totalQuantityOnHand: number;
  locationCount: number;
  locations: InventoryLocationStockSummaryLocation[];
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

export type InventoryStockCardItem = {
  stockNumber: string;
  itemCode: string;
  name: string;
  description: string | null;
  unitOfMeasureName: string | null;
  reorderPoint: number;
};

export type InventoryStockCardMovement = {
  transactionDateUtc: string;
  referenceNumber: string | null;
  /**
   * Serialized backend enum name: StockIn, StockOut, Adjustment, or Transfer.
   */
  transactionType: string;
  department: string | null;
  receiptQuantity: number;
  issuanceQuantity: number;
  adjustmentQuantity: number;
  runningBalance: number;
  remarks: string | null;
};

export type InventoryStockCard = {
  item: InventoryStockCardItem;
  page: number;
  pageSize: number;
  totalCount: number;
  items: InventoryStockCardMovement[];
};
