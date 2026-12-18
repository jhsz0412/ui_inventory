export type DeliveryStatus = 1 | 2 | 3 | 4;

export type DeliveryItem = {
  id: string;
  inventoryItemId: string;
  storageLocationId: string;
  quantityPrepared: number;
};

export type Delivery = {
  id: string;
  deliveryNumber: string;
  requisitionId: string;
  requisitionNumber: string | null;
  departmentName: string | null;
  issuanceId: string | null;
  issuanceNumber: string | null;
  fulfillmentId: string | null;
  isFulfillmentLinked: boolean;
  status: DeliveryStatus;
  preparedByEmployeeId: string | null;
  readyForDispatchByEmployeeId: string | null;
  dispatchedByEmployeeId: string | null;
  createdAtUtc: string;
  readyForDispatchAtUtc: string | null;
  dispatchedAtUtc: string | null;
  remarks: string | null;
  plannedDispatchDate: string | null;
  transportMethod: string | null;
  vehicleDetails: string | null;
  transportContact: string | null;
  dispatchRemarks: string | null;
  issuanceAvailability: DeliveryIssuanceAvailability | null;
  items: DeliveryItem[];
};

export type DeliveryIssuanceOption = {
  issuanceId: string;
  issuanceNumber: string;
  requisitionId: string;
  requisitionNumber: string | null;
  departmentName: string | null;
  fulfillmentId: string | null;
};

export type DeliveryIssuanceQuantity = {
  inventoryItemId: string;
  storageLocationId: string;
  itemName: string | null;
  unitOfMeasure: string | null;
  storageLocationCode: string | null;
  warehouseName: string | null;
  quantityIssued: number;
  quantityRemaining: number;
  quantityPrepared: number;
};

export type DeliveryIssuanceAvailability = {
  reference: DeliveryIssuanceOption;
  status: string;
  items: DeliveryIssuanceQuantity[];
};

export type CreateDeliveryItemRequest = {
  inventoryItemId: string;
  storageLocationId: string;
  quantityPrepared: number;
};

export type DeliveryPreparationRequest = {
  remarks: string | null;
  plannedDispatchDate?: string | null;
  transportMethod?: string | null;
  vehicleDetails?: string | null;
  transportContact?: string | null;
  dispatchRemarks?: string | null;
  items: CreateDeliveryItemRequest[];
};

export type CreateDeliveryRequest = DeliveryPreparationRequest & {
  requestId: string;
  requisitionId: string;
  issuanceId: string;
};
