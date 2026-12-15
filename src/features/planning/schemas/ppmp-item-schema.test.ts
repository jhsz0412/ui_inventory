import { describe, expect, it } from "vitest";

import {
  addPpmpItemSchema,
  parseEstimatedUnitCost,
  updatePpmpItemSchema,
} from "@/features/planning/schemas/ppmp-item-schema";

const INVENTORY_ITEM_ID = "33333333-3333-4333-8333-333333333333";

describe("parseEstimatedUnitCost", () => {
  it("treats a cleared cost input as zero", () => {
    expect(parseEstimatedUnitCost("")).toBe(0);
    expect(parseEstimatedUnitCost(null)).toBe(0);
    expect(parseEstimatedUnitCost(undefined)).toBe(0);
    expect(parseEstimatedUnitCost(Number.NaN)).toBe(0);
  });

  it("keeps a numeric cost unchanged", () => {
    expect(parseEstimatedUnitCost(0)).toBe(0);
    expect(parseEstimatedUnitCost(12.5)).toBe(12.5);
    expect(parseEstimatedUnitCost("7.25")).toBe(7.25);
  });
});

describe("PPMP item schemas", () => {
  it("accepts a zero or blank estimated unit cost", () => {
    expect(
      addPpmpItemSchema.safeParse({
        inventoryItemId: INVENTORY_ITEM_ID,
        plannedQuantity: 5,
        estimatedUnitCost: 0,
      }).success,
    ).toBe(true);

    const blank = addPpmpItemSchema.safeParse({
      inventoryItemId: INVENTORY_ITEM_ID,
      plannedQuantity: 5,
      estimatedUnitCost: parseEstimatedUnitCost(""),
    });

    expect(blank.success).toBe(true);
    expect(blank.data?.estimatedUnitCost).toBe(0);
  });

  it("still rejects a negative unit cost", () => {
    expect(
      addPpmpItemSchema.safeParse({
        inventoryItemId: INVENTORY_ITEM_ID,
        plannedQuantity: 5,
        estimatedUnitCost: -1,
      }).success,
    ).toBe(false);

    expect(
      updatePpmpItemSchema.safeParse({
        plannedQuantity: 5,
        estimatedUnitCost: -0.01,
      }).success,
    ).toBe(false);
  });

  it("still requires a positive planned quantity", () => {
    for (const plannedQuantity of [0, -3]) {
      expect(
        addPpmpItemSchema.safeParse({
          inventoryItemId: INVENTORY_ITEM_ID,
          plannedQuantity,
          estimatedUnitCost: 0,
        }).success,
      ).toBe(false);
    }
  });
});
