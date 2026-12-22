import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import WarehousesPage from "@/features/inventory/pages/WarehousesPage";

const warehouse = vi.hoisted(() => ({
  id: "main",
  name: "Main warehouse",
  code: "MAIN",
  description: "Central supplies",
  isActive: true,
  createdAtUtc: "2026-01-01T00:00:00Z",
}));

vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({
    hasPermission: (permission: string) => ["inventory.warehouses.read", "inventory.warehouses.update"].includes(permission),
  }),
}));

vi.mock("@/features/inventory/hooks/use-warehouses", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/features/inventory/hooks/use-warehouses")>(),
  useWarehouses: () => ({
    data: [warehouse],
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
}));

it("keeps warehouse lifecycle actions behind their existing permissions", () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <WarehousesPage />
    </QueryClientProvider>,
  );

  expect(screen.queryByRole("button", { name: "Add warehouse" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Open menu actions for Main warehouse" }));
  expect(screen.getAllByRole("menuitem").map((item) => item.textContent))
    .toEqual(["View details", "Edit warehouse", "Deactivate warehouse"]);
  fireEvent.click(screen.getByRole("menuitem", { name: "Deactivate warehouse" }));
  expect(screen.getByRole("dialog", { name: "Deactivate warehouse?" })).toBeTruthy();
});
