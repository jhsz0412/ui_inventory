import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import StorageLocationsPage from "@/features/inventory/pages/StorageLocationsPage";

const fixtures = vi.hoisted(() => ({
  warehouses: [
    { id: "main", code: "MAIN", name: "Main warehouse", isActive: true },
    { id: "annex", code: "ANNEX", name: "Annex warehouse", isActive: true },
  ],
  locations: [
    { id: "1", warehouseId: "main", code: "A1", name: "Main shelf", isActive: true, createdAtUtc: "2026-01-01T00:00:00Z" },
    { id: "2", warehouseId: "annex", code: "A1", name: "Legacy shelf", isActive: false, createdAtUtc: "2026-01-01T00:00:00Z" },
  ],
}));

vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({
    hasPermission: (permission: string) =>
      ["inventory.storage-locations.read", "inventory.warehouses.read"].includes(permission),
  }),
}));

vi.mock("@/features/inventory/hooks/use-warehouses", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/features/inventory/hooks/use-warehouses")>(),
  useWarehouses: () => ({
    data: fixtures.warehouses,
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/features/inventory/hooks/use-storage-locations", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/features/inventory/hooks/use-storage-locations")>(),
  useStorageLocations: ({ warehouseId }: { warehouseId?: string }) => ({
    data: fixtures.locations.filter((location) => !warehouseId || location.warehouseId === warehouseId),
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
  useStorageLocation: (id: string) => ({
    data: fixtures.locations.find((location) => location.id === id),
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

it("filters within the selected warehouse and opens the correct location details", () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <StorageLocationsPage />
    </QueryClientProvider>,
  );

  fireEvent.change(screen.getByRole("combobox", { name: "Filter storage locations by warehouse" }), {
    target: { value: "annex" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Inactive 1" }));
  expect(screen.queryByText("Main shelf")).toBeNull();
  expect(screen.getByText("Legacy shelf")).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Open menu actions for Legacy shelf" }));
  expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual(["View details"]);
  fireEvent.click(screen.getByRole("menuitem", { name: "View details" }));
  expect(screen.getByRole("dialog", { name: "Storage location details" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Close panel" })).toBeTruthy();
});
