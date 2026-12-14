import type { RequisitionParty } from "@/features/requisitions/types/requisition";

/**
 * Mirrors `Requisitions.Application.DTOs.RequisitionIssuanceResponse` and
 * `RequisitionIssuanceItemResponse`. `Status` is a string enum name on the
 * backend (`Issued` after a successful issuance).
 */
export type RequisitionIssuanceItem = {
  id: string;
  requisitionItemId: string;
  inventoryItemId: string;
  storageLocationId: string;
  quantityIssued: number;
};

export type RequisitionIssuanceSummary = {
  id: string;
  issuanceNumber: string;
  requisitionId: string;
  issuedByEmployeeId: string;
  issuedAtUtc: string;
  status: string;
  remarks: string | null;
  createdAtUtc: string;
  items: RequisitionIssuanceItem[];
};

/**
 * Mirrors `RequisitionIssuanceDetailResponse`. It adds the RIS signatories and
 * the inventory/storage-location labels of every issued line.
 */
export type RequisitionIssuanceDetailItem = RequisitionIssuanceItem & {
  stockNumber: string | null;
  itemName: string | null;
  unitOfMeasure: string | null;
  storageLocationCode: string | null;
  storageLocationName: string | null;
  warehouseCode: string | null;
  warehouseName: string | null;
};

export type RequisitionIssuanceDetail = {
  id: string;
  issuanceNumber: string;
  requisitionId: string;
  requisitionNumber: string;
  responsibilityCenterCode: string | null;
  requestedBy: RequisitionParty | null;
  approvedBy: RequisitionParty | null;
  issuedBy: RequisitionParty | null;
  receivedBy: RequisitionParty | null;
  issuedAtUtc: string;
  status: string;
  remarks: string | null;
  items: RequisitionIssuanceDetailItem[];
};

/** Mirrors `RequisitionIssuanceReturnResponse`. */
export type RequisitionIssuanceReturnItem = {
  id: string;
  issuanceItemId: string;
  storageLocationId: string;
  quantityReturned: number;
};

export type RequisitionIssuanceReturn = {
  id: string;
  referenceNumber: string;
  requisitionId: string;
  issuanceDocumentId: string;
  returnedByEmployeeId: string;
  returnedAtUtc: string;
  remarks: string | null;
  createdAtUtc: string;
  items: RequisitionIssuanceReturnItem[];
};

/** Mirrors `RequisitionIssuanceCorrectionResponse`. */
export type RequisitionIssuanceCorrectionItem = {
  id: string;
  issuanceItemId: string;
  originalQuantity: number;
  correctedQuantity: number;
  difference: number;
};

export type RequisitionIssuanceCorrection = {
  id: string;
  referenceNumber: string;
  requisitionId: string;
  issuanceDocumentId: string;
  correctedByEmployeeId: string;
  correctedAtUtc: string;
  remarks: string | null;
  createdAtUtc: string;
  items: RequisitionIssuanceCorrectionItem[];
};

/** Request types accepted by the issuance, return and correction endpoints. */
export type CreateIssuanceItemRequest = {
  requisitionItemId: string;
  storageLocationId: string;
  quantityIssued: number;
};

export type CreateIssuanceRequest = {
  /** Client-generated idempotency identifier; replaying it never reissues stock. */
  requestId: string;
  remarks: string | null;
  items: CreateIssuanceItemRequest[];
};

export type CreateReturnItemRequest = {
  issuanceItemId: string;
  storageLocationId: string;
  quantityReturned: number;
};

export type CreateReturnRequest = {
  requestId: string;
  remarks: string | null;
  items: CreateReturnItemRequest[];
};

export type CreateCorrectionItemRequest = {
  issuanceItemId: string;
  correctedQuantity: number;
};

export type CreateCorrectionRequest = {
  requestId: string;
  remarks: string | null;
  items: CreateCorrectionItemRequest[];
};
