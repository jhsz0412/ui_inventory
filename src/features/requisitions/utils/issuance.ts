import type { RequisitionItem } from "@/features/requisitions/types/requisition";
import type {
  RequisitionIssuanceCorrection,
  RequisitionIssuanceReturn,
} from "@/features/requisitions/types/issuance";

/**
 * Client-generated idempotency identifier for issuance, return and correction
 * requests. The backend replays the original document for the same value, so a
 * retry never moves stock twice.
 */
export function createRequestId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }

  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const value = char === "x" ? random : (random & 0x3) | 0x8;

    return value.toString(16);
  });
}

/**
 * Quantity a warehouse can still issue for one requisition item.
 *
 * The backend sends `RemainingQuantity`; when it is absent the value is derived
 * from the requested and fulfilled quantities so the UI never shows a negative
 * remaining quantity.
 */
export function getIssuableQuantity(item: RequisitionItem) {
  if (typeof item.remainingQuantity === "number") {
    return Math.max(0, item.remainingQuantity);
  }

  return Math.max(0, item.quantityRequested - item.fulfilledQuantity);
}

/** Cumulative returned quantity per issuance item. */
export function sumReturnedByIssuanceItem(
  returns: RequisitionIssuanceReturn[] | undefined,
) {
  const totals = new Map<string, number>();

  for (const returnDocument of returns ?? []) {
    for (const item of returnDocument.items) {
      totals.set(
        item.issuanceItemId,
        (totals.get(item.issuanceItemId) ?? 0) + item.quantityReturned,
      );
    }
  }

  return totals;
}

/**
 * Corrected quantity per issuance item. The backend allows at most one
 * correction per issuance item, so the newest record is the effective one.
 */
export function mapCorrectedQuantities(
  corrections: RequisitionIssuanceCorrection[] | undefined,
) {
  const corrected = new Map<string, number>();

  for (const correction of corrections ?? []) {
    for (const item of correction.items) {
      corrected.set(item.issuanceItemId, item.correctedQuantity);
    }
  }

  return corrected;
}

/**
 * Quantity that may still be returned for one issuance line: the effective
 * issued quantity (corrected when a correction exists) minus what was already
 * returned. Same rule the backend enforces.
 */
export function getReturnableQuantity(
  quantityIssued: number,
  alreadyReturned: number,
  correctedQuantity?: number | null,
) {
  const effectiveQuantity = correctedQuantity ?? quantityIssued;

  return Math.max(0, effectiveQuantity - alreadyReturned);
}

/** Backend rejects zero and negative issuance quantities. */
export function validateIssuedQuantity(
  quantity: number,
  remaining: number,
  availableAtLocation: number | null,
) {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return "Issued quantity must be greater than zero.";
  }

  if (quantity > remaining) {
    return "Issued quantity cannot exceed the remaining quantity.";
  }

  if (availableAtLocation !== null && quantity > availableAtLocation) {
    return "Issued quantity cannot exceed the stock on hand at that storage location.";
  }

  return null;
}

export function validateReturnQuantity(quantity: number, returnable: number) {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    return "Returned quantity must be greater than zero.";
  }

  if (quantity > returnable) {
    return "Returned quantity cannot exceed the quantity still eligible for return.";
  }

  return null;
}

export function validateCorrectedQuantity(
  correctedQuantity: number,
  originalQuantity: number,
  alreadyReturned: number,
) {
  if (!Number.isFinite(correctedQuantity) || correctedQuantity <= 0) {
    return "Corrected quantity must be greater than zero.";
  }

  if (correctedQuantity === originalQuantity) {
    return "A correction must change the issued quantity.";
  }

  if (correctedQuantity < alreadyReturned) {
    return "Corrected quantity cannot be lower than the quantity already returned.";
  }

  return null;
}
