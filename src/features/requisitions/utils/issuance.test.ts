import { describe, expect, it } from "vitest";

import type { RequisitionItem } from "@/features/requisitions/types/requisition";
import type {
  RequisitionIssuanceCorrection,
  RequisitionIssuanceReturn,
} from "@/features/requisitions/types/issuance";
import {
  createRequestId,
  getIssuableQuantity,
  getReturnableQuantity,
  mapCorrectedQuantities,
  sumReturnedByIssuanceItem,
  validateCorrectedQuantity,
  validateIssuedQuantity,
  validateReturnQuantity,
} from "@/features/requisitions/utils/issuance";

function makeItem(overrides: Partial<RequisitionItem> = {}): RequisitionItem {
  return {
    id: "req-item-1",
    ppmpItemId: "ppmp-item-1",
    inventoryItemId: "item-1",
    quantityRequested: 10,
    fulfilledQuantity: 4,
    estimatedUnitCost: 5,
    notes: null,
    stockNumber: "000123",
    itemName: "Flour",
    unitOfMeasure: "Kilogram",
    unitOfMeasureCode: "kg",
    remainingQuantity: 6,
    ...overrides,
  };
}

describe("getIssuableQuantity", () => {
  it("uses the backend remaining quantity", () => {
    expect(getIssuableQuantity(makeItem())).toBe(6);
  });

  it("derives the remaining quantity when the backend omits it", () => {
    expect(getIssuableQuantity(makeItem({ remainingQuantity: null }))).toBe(6);
  });

  it("never returns a negative quantity", () => {
    expect(
      getIssuableQuantity(
        makeItem({ remainingQuantity: null, fulfilledQuantity: 12 }),
      ),
    ).toBe(0);
  });
});

describe("returns and corrections totals", () => {
  const returns: RequisitionIssuanceReturn[] = [
    {
      id: "return-1",
      referenceNumber: "RET-1",
      requisitionId: "req-1",
      issuanceDocumentId: "issuance-1",
      returnedByEmployeeId: "employee-2",
      returnedAtUtc: "2026-02-02T09:00:00Z",
      remarks: null,
      createdAtUtc: "2026-02-02T09:00:00Z",
      items: [
        {
          id: "return-item-1",
          issuanceItemId: "issuance-item-1",
          storageLocationId: "location-1",
          quantityReturned: 2,
        },
      ],
    },
    {
      id: "return-2",
      referenceNumber: "RET-2",
      requisitionId: "req-1",
      issuanceDocumentId: "issuance-1",
      returnedByEmployeeId: "employee-2",
      returnedAtUtc: "2026-02-03T09:00:00Z",
      remarks: null,
      createdAtUtc: "2026-02-03T09:00:00Z",
      items: [
        {
          id: "return-item-2",
          issuanceItemId: "issuance-item-1",
          storageLocationId: "location-1",
          quantityReturned: 1,
        },
      ],
    },
  ];

  const corrections: RequisitionIssuanceCorrection[] = [
    {
      id: "correction-1",
      referenceNumber: "COR-1",
      requisitionId: "req-1",
      issuanceDocumentId: "issuance-1",
      correctedByEmployeeId: "employee-2",
      correctedAtUtc: "2026-02-04T09:00:00Z",
      remarks: null,
      createdAtUtc: "2026-02-04T09:00:00Z",
      items: [
        {
          id: "correction-item-1",
          issuanceItemId: "issuance-item-1",
          originalQuantity: 10,
          correctedQuantity: 8,
          difference: -2,
        },
      ],
    },
  ];

  it("sums cumulative returned quantities per issuance item", () => {
    expect(sumReturnedByIssuanceItem(returns).get("issuance-item-1")).toBe(3);
    expect(sumReturnedByIssuanceItem(undefined).size).toBe(0);
  });

  it("maps the effective corrected quantity per issuance item", () => {
    expect(mapCorrectedQuantities(corrections).get("issuance-item-1")).toBe(8);
  });

  it("limits returns to the corrected quantity when a correction exists", () => {
    expect(getReturnableQuantity(10, 3, 8)).toBe(5);
  });

  it("limits returns to the issued quantity without a correction", () => {
    expect(getReturnableQuantity(10, 3)).toBe(7);
  });

  it("never returns a negative returnable quantity", () => {
    expect(getReturnableQuantity(4, 5)).toBe(0);
  });
});

describe("validateIssuedQuantity", () => {
  it("rejects zero and negative quantities", () => {
    expect(validateIssuedQuantity(0, 5, 10)).toMatch(/greater than zero/i);
    expect(validateIssuedQuantity(-1, 5, 10)).toMatch(/greater than zero/i);
  });

  it("rejects a quantity above the remaining requisition quantity", () => {
    expect(validateIssuedQuantity(6, 5, 100)).toMatch(/remaining quantity/i);
  });

  it("rejects a quantity above the stock on hand at the location", () => {
    expect(validateIssuedQuantity(5, 5, 2)).toMatch(/stock on hand/i);
  });

  it("accepts a quantity within both limits", () => {
    expect(validateIssuedQuantity(5, 5, 5)).toBeNull();
  });

  it("skips the stock check when the balance is unknown", () => {
    expect(validateIssuedQuantity(5, 5, null)).toBeNull();
  });
});

describe("validateReturnQuantity", () => {
  it("rejects zero and negative quantities", () => {
    expect(validateReturnQuantity(0, 5)).toMatch(/greater than zero/i);
  });

  it("rejects a quantity above the returnable quantity", () => {
    expect(validateReturnQuantity(6, 5)).toMatch(/eligible for return/i);
  });

  it("accepts the full returnable quantity", () => {
    expect(validateReturnQuantity(5, 5)).toBeNull();
  });
});

describe("validateCorrectedQuantity", () => {
  it("rejects an unchanged quantity", () => {
    expect(validateCorrectedQuantity(10, 10, 0)).toMatch(/must change/i);
  });

  it("rejects a corrected quantity below the returned quantity", () => {
    expect(validateCorrectedQuantity(4, 10, 5)).toMatch(/already returned/i);
  });

  it("accepts a lower quantity that is not below the returned quantity", () => {
    expect(validateCorrectedQuantity(6, 10, 5)).toBeNull();
  });

  it("accepts a higher quantity", () => {
    expect(validateCorrectedQuantity(12, 10, 0)).toBeNull();
  });
});

describe("createRequestId", () => {
  it("returns distinct identifiers so a retry cannot be confused with a new request", () => {
    const first = createRequestId();
    const second = createRequestId();

    expect(first).not.toBe(second);
    expect(first).toMatch(/^[0-9a-f-]{36}$/i);
  });
});
