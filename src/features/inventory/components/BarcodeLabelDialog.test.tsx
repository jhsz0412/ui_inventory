import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import BarcodeLabelDialog from "@/features/inventory/components/BarcodeLabelDialog";
import type { InventoryStockBalanceSummary } from "@/features/inventory/types/inventory-stock";

const jsBarcodeMock = vi.hoisted(() => vi.fn());

vi.mock("jsbarcode", () => ({
  default: jsBarcodeMock,
}));

const item: InventoryStockBalanceSummary = {
  inventoryItemId: "item-1",
  itemCode: "FLR-001",
  stockNumber: "000001",
  itemName: "Flour",
  quantityOnHand: 20,
  reorderLevel: 5,
  isActive: true,
  lastUpdatedUtc: "2026-01-01T00:00:00Z",
  status: "InStock",
};

beforeEach(() => {
  jsBarcodeMock.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("BarcodeLabelDialog", () => {
  it("renders a Code 128 barcode for the stock number", () => {
    render(<BarcodeLabelDialog item={item} onClose={vi.fn()} />);

    expect(jsBarcodeMock).toHaveBeenCalledTimes(1);
    expect(jsBarcodeMock.mock.calls[0][1]).toBe("000001");
    expect(jsBarcodeMock.mock.calls[0][2]).toEqual(
      expect.objectContaining({ format: "CODE128" }),
    );
    expect(screen.getByText("Flour")).toBeTruthy();
    expect(screen.getByText(/Item code: FLR-001/)).toBeTruthy();
    expect(screen.getByRole("img", { name: "Barcode 000001" })).toBeTruthy();
  });

  it("prints the label through a print window", () => {
    const write = vi.fn();
    const print = vi.fn();
    const focus = vi.fn();
    const open = vi.spyOn(window, "open").mockReturnValue({
      document: {
        open: vi.fn(),
        write,
        close: vi.fn(),
      },
      addEventListener: vi.fn(),
      close: vi.fn(),
      focus,
      print,
    } as unknown as Window);

    render(<BarcodeLabelDialog item={item} onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Print label" }));

    expect(open).toHaveBeenCalled();
    expect(write).toHaveBeenCalledWith(
      expect.stringContaining("Flour"),
    );
    expect(write).toHaveBeenCalledWith(
      expect.stringContaining("Barcode label 000001"),
    );
    expect(focus).toHaveBeenCalled();
    expect(print).toHaveBeenCalled();
  });

  it("closes the dialog", () => {
    const onClose = vi.fn();

    render(<BarcodeLabelDialog item={item} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalled();
  });
});
