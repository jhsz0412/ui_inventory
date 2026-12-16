/**
 * Mirrors `Delivery.Application.DTOs.DeliveryResponse`.
 *
 * `DeliveryStatus` is serialized as a number because the API host does not
 * register a string enum converter:
 * 1 = Preparing, 2 = ReadyForDispatch, 3 = Dispatched, 4 = Cancelled.
 */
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
  issuanceId: string | null;
  isFulfillmentLinked: boolean;
  status: DeliveryStatus;
  preparedByEmployeeId: string | null;
  dispatchedByEmployeeId: string | null;
  createdAtUtc: string;
  readyForDispatchAtUtc: string | null;
  dispatchedAtUtc: string | null;
  remarks: string | null;
  items: DeliveryItem[];
};

export type CreateDeliveryItemRequest = {
  inventoryItemId: string;
  storageLocationId: string;
  quantityPrepared: number;
};

export type CreateDeliveryRequest = {
  requisitionId: string;
  /** Optional formal issuance this delivery transfers. */
  issuanceId?: string | null;
  preparedByEmployeeId: string;
  remarks: string | null;
  items: CreateDeliveryItemRequest[];
};
