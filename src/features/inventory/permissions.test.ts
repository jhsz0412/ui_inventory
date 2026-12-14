import { describe, expect, it } from "vitest";

import {
  INVENTORY_PERMISSIONS,
  INVENTORY_STOCK_TRANSFER_PERMISSIONS,
} from "@/features/inventory/permissions";

describe("inventory permissions", () => {
  it("includes the backend stock card read permission", () => {
    expect(INVENTORY_PERMISSIONS.stockCardRead).toBe(
      "inventory.stock-card.read",
    );
  });

  it("gates transfers with both issue and receive", () => {
    expect([...INVENTORY_STOCK_TRANSFER_PERMISSIONS]).toEqual([
      "inventory.stock.issue",
      "inventory.stock.receive",
    ]);
  });

  it("does not define a transfer permission that the backend lacks", () => {
    expect(
      Object.values(INVENTORY_PERMISSIONS).some((permission) =>
        permission.includes("transfer"),
      ),
    ).toBe(false);
  });
});
