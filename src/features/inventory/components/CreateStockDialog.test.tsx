import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import CreateStockDialog from "@/features/inventory/components/CreateStockDialog";

const ids = vi.hoisted(() => ({
  item: "11111111-1111-4111-8111-111111111111",
  category: "22222222-2222-4222-8222-222222222222",
  unit: "33333333-3333-4333-8333-333333333333",
  warehouseA: "44444444-4444-4444-8444-444444444444",
  warehouseB: "55555555-5555-4555-8555-555555555555",
  locationA: "66666666-6666-4666-8666-666666666666",
  locationB: "77777777-7777-4777-8777-777777777777",
}));

const ITEM_ID = ids.item;
const WAREHOUSE_A = ids.warehouseA;
const LOCATION_A = ids.locationA;
const LOCATION_B = ids.locationB;

const createStockMock = vi.hoisted(() => vi.fn());

const fixtures = vi.hoisted(() => {
  const fixtureIds = {
    item: "11111111-1111-4111-8111-111111111111",
    category: "22222222-2222-4222-8222-222222222222",
    unit: "33333333-3333-4333-8333-333333333333",
    warehouseA: "44444444-4444-4444-8444-444444444444",
    warehouseB: "55555555-5555-4555-8555-555555555555",
    locationA: "66666666-6666-4666-8666-666666666666",
    locationB: "77777777-7777-4777-8777-777777777777",
  };

  return {
    item: {
      id: fixtureIds.item,
      itemCode: "FLR-001",
      stockNumber: "000123",
      name: "Flour",
      description: null,
      categoryId: fixtureIds.category,
      unitOfMeasureId: fixtureIds.unit,
      reorderLevel: 10,
      isActive: true,
    },
    category: {
      id: fixtureIds.category,
      code: "DRY",
      name: "Dry goods",
      description: null,
      isActive: true,
    },
    unit: {
      id: fixtureIds.unit,
      code: "KG",
      name: "Kilogram",
      isActive: true,
    },
    warehouses: [
      {
        id: fixtureIds.warehouseA,
        code: "WH-A",
        name: "Main Warehouse",
        description: null,
        isActive: true,
        createdAtUtc: "2026-01-01T00:00:00Z",
      },
      {
        id: fixtureIds.warehouseB,
        code: "WH-B",
        name: "Secondary Warehouse",
        description: null,
        isActive: true,
        createdAtUtc: "2026-01-01T00:00:00Z",
      },
    ],
    locations: [
      {
        id: fixtureIds.locationA,
        warehouseId: fixtureIds.warehouseA,
        code: "A-01",
        name: "Aisle 1",
        description: null,
        isActive: true,
        createdAtUtc: "2026-01-01T00:00:00Z",
      },
      {
        id: fixtureIds.locationB,
        warehouseId: fixtureIds.warehouseB,
        code: "B-01",
        name: "Aisle 2",
        description: null,
        isActive: true,
        createdAtUtc: "2026-01-01T00:00:00Z",
      },
    ],
  };
});

vi.mock("@/features/inventory/api/inventory-api", () => ({
  createInventoryStock: createStockMock,
}));

vi.mock("@/features/inventory/hooks/use-inventory-items", () => ({
  inventoryItemsQueryKey: ["inventory", "items"],
  useInventoryItems: () => ({
    data: [fixtures.item],
    isPending: false,
    isError: false,
    error: null,
  }),
}));

vi.mock(
  "@/features/inventory/hooks/use-inventory-categories",
  () => ({
    useInventoryCategories: () => ({
      data: [fixtures.category],
      isPending: false,
      isError: false,
      error: null,
    }),
  }),
);

vi.mock("@/features/inventory/hooks/use-units-of-measure", () => ({
  useUnitsOfMeasure: () => ({
    data: [fixtures.unit],
    isPending: false,
    isError: false,
    error: null,
  }),
}));

vi.mock("@/features/inventory/hooks/use-warehouses", () => ({
  useWarehouses: () => ({
    data: fixtures.warehouses,
    isPending: false,
    isError: false,
    error: null,
  }),
}));

vi.mock("@/features/inventory/hooks/use-storage-locations", () => ({
  useStorageLocations: (options?: { warehouseId?: string }) => ({
    data: options?.warehouseId
      ? fixtures.locations.filter(
          (location) => location.warehouseId === options.warehouseId,
        )
      : [],
    isPending: false,
    isError: false,
    error: null,
  }),
}));

function renderDialog() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <CreateStockDialog onClose={vi.fn()} onSuccess={vi.fn()} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  createStockMock.mockReset();
  createStockMock.mockResolvedValue({
    inventoryItemId: ITEM_ID,
    itemCode: "FLR-001",
    stockNumber: "000001",
    itemName: "Flour",
    quantityOnHand: 50,
    reorderLevel: 10,
    isActive: true,
    lastUpdatedUtc: "2026-01-01T00:00:00Z",
    status: "InStock",
  });
});

describe("CreateStockDialog", () => {
  it("auto-fills category, unit, and reorder level when an item is selected", () => {
    renderDialog();

    fireEvent.change(screen.getByLabelText(/inventory item/i), {
      target: { value: ITEM_ID },
    });

    expect(
      (screen.getByLabelText(/category/i) as HTMLInputElement).value,
    ).toBe("DRY — Dry goods");
    expect(
      (screen.getByLabelText(/unit of measure/i) as HTMLInputElement).value,
    ).toBe("KG — Kilogram");
    expect(
      (screen.getByLabelText(/reorder level/i) as HTMLInputElement).value,
    ).toBe("10");
  });

  it("filters storage locations by the selected warehouse and submits", async () => {
    const onSuccess = vi.fn();
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <CreateStockDialog onClose={vi.fn()} onSuccess={onSuccess} />
      </QueryClientProvider>,
    );

    const locationSelect = screen.getByLabelText(
      /storage location/i,
    ) as HTMLSelectElement;
    expect(locationSelect.disabled).toBe(true);

    fireEvent.change(screen.getByLabelText(/inventory item/i), {
      target: { value: ITEM_ID },
    });
    fireEvent.change(screen.getByLabelText(/warehouse/i), {
      target: { value: WAREHOUSE_A },
    });

    const locationOptions = Array.from(locationSelect.options).map(
      (option) => option.value,
    );
    expect(locationOptions).toContain(LOCATION_A);
    expect(locationOptions).not.toContain(LOCATION_B);

    fireEvent.change(locationSelect, { target: { value: LOCATION_A } });
    fireEvent.change(screen.getByLabelText(/quantity on hand/i), {
      target: { value: "50" },
    });

    expect(screen.getByText("In Stock")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Create stock" }),
    );

    await waitFor(() => {
      expect(createStockMock).toHaveBeenCalledWith({
        inventoryItemId: ITEM_ID,
        storageLocationId: LOCATION_A,
        quantityOnHand: 50,
        reorderLevel: 10,
        remarks: null,
      });
    });

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalled();
    });
  });

  it("shows a low stock preview when quantity is at or below reorder level", () => {
    renderDialog();

    fireEvent.change(screen.getByLabelText(/inventory item/i), {
      target: { value: ITEM_ID },
    });
    fireEvent.change(screen.getByLabelText(/quantity on hand/i), {
      target: { value: "5" },
    });

    expect(screen.getByText("Low Stock")).toBeTruthy();
  });
});
