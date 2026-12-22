import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import AdjustStockDialog from "@/features/inventory/components/AdjustStockDialog";
import IssueStockDialog from "@/features/inventory/components/IssueStockDialog";
import ReceiveStockDialog from "@/features/inventory/components/ReceiveStockDialog";
import TransferStockDialog from "@/features/inventory/components/TransferStockDialog";
import type { InventoryStockBalanceSummary } from "@/features/inventory/types/inventory-stock";

const LOCATION_A = "11111111-1111-4111-8111-111111111111";
const LOCATION_B = "22222222-2222-4222-8222-222222222222";

const stockItem: InventoryStockBalanceSummary = {
  inventoryItemId: "item-1",
  itemCode: "FLR-001",
  stockNumber: "000001",
  itemName: "Flour",
  quantityOnHand: 14,
  reorderLevel: 5,
  isActive: true,
  lastUpdatedUtc: "2026-01-01T00:00:00Z",
  status: "InStock",
};

const locations = [
  {
    id: LOCATION_A,
    label: "MAIN / A-01 — Aisle 1 (10 on hand)",
    quantityOnHand: 10,
  },
  {
    id: LOCATION_B,
    label: "MAIN / A-02 — Aisle 2 (4 on hand)",
    quantityOnHand: 4,
  },
];

vi.mock(
  "@/features/inventory/hooks/use-stock-location-options",
  () => ({
    useStockLocationOptions: (options?: {
      excludeLocationId?: string;
    }) => ({
      options: options?.excludeLocationId
        ? locations.filter(
            (location) => location.id !== options.excludeLocationId,
          )
        : locations,
      locations: [],
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    }),
  }),
);

function renderDialog(node: React.ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>{node}</QueryClientProvider>,
  );
}

describe("stock dialogs", () => {
  it("requires a storage location and reference number to receive", async () => {
    renderDialog(
      <ReceiveStockDialog
        item={stockItem}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
      />,
    );

    const locationSelect = screen.getByLabelText(
      /storage location/i,
    ) as HTMLSelectElement;
    expect(locationSelect.tagName).toBe("SELECT");

    fireEvent.click(
      screen.getByRole("button", { name: "Receive stock" }),
    );

    expect(
      await screen.findByText("Select a storage location."),
    ).toBeTruthy();
    expect(
      screen.getByText("Reference number is required for stock receiving."),
    ).toBeTruthy();
  });

  it("caps the issue quantity at the selected location balance", async () => {
    renderDialog(
      <IssueStockDialog
        item={stockItem}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText(/storage location/i), {
      target: { value: LOCATION_A },
    });
    fireEvent.change(screen.getByLabelText(/quantity to issue/i), {
      target: { value: "11" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Issue stock" }));

    expect(
      await screen.findByText(
        "Quantity cannot exceed the available quantity at this location.",
      ),
    ).toBeTruthy();
  });

  it("prefills the adjustment quantity from the selected location", () => {
    renderDialog(
      <AdjustStockDialog
        item={stockItem}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
      />,
    );

    const quantityInput = screen.getByLabelText(
      /new quantity at this location/i,
    ) as HTMLInputElement;

    fireEvent.change(screen.getByLabelText(/storage location/i), {
      target: { value: LOCATION_A },
    });
    expect(quantityInput.value).toBe("10");

    fireEvent.change(screen.getByLabelText(/storage location/i), {
      target: { value: LOCATION_B },
    });
    expect(quantityInput.value).toBe("4");
  });

  it("requires remarks to adjust and different locations to transfer", async () => {
    const { unmount } = renderDialog(
      <AdjustStockDialog
        item={stockItem}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText(/storage location/i), {
      target: { value: LOCATION_A },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Review adjustment" }),
    );

    expect(
      await screen.findByText("Remarks are required for stock adjustments."),
    ).toBeTruthy();

    unmount();

    renderDialog(
      <TransferStockDialog
        item={stockItem}
        onClose={vi.fn()}
        onSuccess={vi.fn()}
      />,
    );

    const sourceSelect = screen.getByLabelText(
      /from storage location/i,
    ) as HTMLSelectElement;
    const destinationSelect = screen.getByLabelText(
      /to storage location/i,
    ) as HTMLSelectElement;

    fireEvent.change(sourceSelect, { target: { value: LOCATION_A } });

    const destinationOptionValues = within(destinationSelect)
      .getAllByRole("option")
      .map((option) => (option as HTMLOptionElement).value);

    expect(destinationOptionValues).toEqual(["", LOCATION_B]);
  });
});
