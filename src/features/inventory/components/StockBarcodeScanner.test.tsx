import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import StockBarcodeScanner from "@/features/inventory/components/StockBarcodeScanner";
import type { InventoryStockBalanceSummary } from "@/features/inventory/types/inventory-stock";
import { ApiError } from "@/services/api-error";

const lookupState = vi.hoisted(() => ({
  isPending: false,
  isError: false,
  error: null as unknown,
  mutate: vi.fn(),
  reset: vi.fn(),
}));

vi.mock("@/features/inventory/hooks/use-inventory-stock", () => ({
  useLookupInventoryStockByBarcode: () => lookupState,
}));

const stock: InventoryStockBalanceSummary = {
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
  lookupState.isPending = false;
  lookupState.isError = false;
  lookupState.error = null;
  lookupState.mutate.mockReset();
  lookupState.reset.mockReset();
  lookupState.reset.mockImplementation(() => {
    lookupState.isError = false;
    lookupState.error = null;
  });
});

describe("StockBarcodeScanner", () => {
  it("requires a barcode before looking up stock", () => {
    render(<StockBarcodeScanner onFound={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Find stock" }));

    expect(screen.getByRole("alert").textContent).toContain(
      "Scan or enter a barcode first.",
    );
    expect(lookupState.mutate).not.toHaveBeenCalled();
  });

  it("trims the scanned barcode, opens the result, and clears the input", () => {
    const onFound = vi.fn();
    lookupState.mutate.mockImplementation(
      (
        _barcode: string,
        options?: { onSuccess?: (found: InventoryStockBalanceSummary) => void },
      ) => {
        options?.onSuccess?.(stock);
      },
    );

    render(<StockBarcodeScanner onFound={onFound} />);

    const input = screen.getByLabelText(/scan barcode/i) as HTMLInputElement;
    fireEvent.change(input, { target: { value: " 000001 " } });
    fireEvent.click(screen.getByRole("button", { name: "Find stock" }));

    expect(lookupState.mutate).toHaveBeenCalledWith(
      "000001",
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    );
    expect(onFound).toHaveBeenCalledWith(stock);
    expect(input.value).toBe("");
  });

  it("shows lookup errors and clears them when the input changes", () => {
    lookupState.isError = true;
    lookupState.error = new ApiError(
      "No inventory stock was found for barcode '999999'.",
      404,
    );

    render(<StockBarcodeScanner onFound={vi.fn()} />);

    expect(screen.getByRole("alert").textContent).toContain(
      "No inventory stock was found for barcode '999999'.",
    );

    fireEvent.change(screen.getByLabelText(/scan barcode/i), {
      target: { value: "000001" },
    });

    expect(lookupState.reset).toHaveBeenCalled();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("renders compact mode without helper text", () => {
    render(<StockBarcodeScanner compact onFound={vi.fn()} />);

    expect(screen.getByLabelText(/scan stock barcode/i)).toBeTruthy();
    expect(
      screen.queryByText(/Use a USB or Bluetooth scanner/i),
    ).toBeNull();
  });

  it("disables the input while a lookup is in progress", () => {
    lookupState.isPending = true;

    render(<StockBarcodeScanner onFound={vi.fn()} />);

    expect(
      (screen.getByLabelText(/scan barcode/i) as HTMLInputElement).disabled,
    ).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Finding stock..." }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });
});
