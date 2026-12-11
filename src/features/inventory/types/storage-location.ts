export type StorageLocation = {
  id: string;
  warehouseId: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAtUtc: string;
};
