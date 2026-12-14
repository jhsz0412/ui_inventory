export const INVENTORY_PERMISSIONS = {
  itemsRead: "inventory.items.read",
  itemsCreate: "inventory.items.create",
  itemsUpdate: "inventory.items.update",
  itemsDelete: "inventory.items.delete",
  itemsRestore: "inventory.items.restore",
  itemsDeletePermanent: "inventory.items.delete-permanent",
  categoriesRead: "inventory.categories.read",
  categoriesCreate: "inventory.categories.create",
  categoriesUpdate: "inventory.categories.update",
  categoriesDelete: "inventory.categories.delete",
  unitsRead: "inventory.units.read",
  unitsCreate: "inventory.units.create",
  unitsUpdate: "inventory.units.update",
  unitsDelete: "inventory.units.delete",
  warehousesRead: "inventory.warehouses.read",
  warehousesCreate: "inventory.warehouses.create",
  warehousesUpdate: "inventory.warehouses.update",
  warehousesDelete: "inventory.warehouses.delete",
  storageLocationsRead: "inventory.storage-locations.read",
  storageLocationsCreate: "inventory.storage-locations.create",
  storageLocationsUpdate: "inventory.storage-locations.update",
  storageLocationsManage: "inventory.storage-locations.manage",
  storageLocationsDelete: "inventory.storage-locations.delete",
  stockRead: "inventory.stock.read",
  stockReceive: "inventory.stock.receive",
  stockIssue: "inventory.stock.issue",
  stockAdjust: "inventory.stock.adjust",
  stockCardRead: "inventory.stock-card.read",
} as const;

/**
 * Moving stock between locations removes it from the source and adds it to
 * the destination, so the backend requires both the issue and receive
 * permissions. There is no dedicated `inventory.stock.transfer` permission.
 */
export const INVENTORY_STOCK_TRANSFER_PERMISSIONS = [
  INVENTORY_PERMISSIONS.stockIssue,
  INVENTORY_PERMISSIONS.stockReceive,
] as const;
