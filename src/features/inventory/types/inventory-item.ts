export type InventoryItem = {
  id: string;
  itemCode: string;
  /**
   * Backend-generated, six-digit stock number. Immutable after creation.
   */
  stockNumber: string;
  name: string;
  description: string | null;
  categoryId: string;
  unitOfMeasureId: string;
  reorderLevel: number;
  isActive: boolean;
};
