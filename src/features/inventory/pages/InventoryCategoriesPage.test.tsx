import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import InventoryCategoriesPage from "@/features/inventory/pages/InventoryCategoriesPage";

const records = vi.hoisted(() => [
  { id: "1", name: "Office Supplies", code: "OFFICE", isActive: true },
  { id: "2", name: "Legacy record", code: "OLD", isActive: false },
]);

vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({ hasPermission: (permission: string) => permission === "inventory.categories.read" }),
}));

vi.mock("@/features/inventory/hooks/use-inventory-categories", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/features/inventory/hooks/use-inventory-categories")>(),
  useInventoryCategories: () => ({
    data: records,
    isPending: false,
    isSuccess: true,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
  useInventoryCategory: (id: string) => ({
    data: records.find((record) => record.id === id),
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

it("filters categories by status and opens a read-only details panel", () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <InventoryCategoriesPage />
    </QueryClientProvider>,
  );

  fireEvent.click(screen.getByRole("button", { name: "Inactive 1" }));
  expect(screen.queryByText("Office Supplies")).toBeNull();
  expect(screen.getByText("Legacy record")).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Open menu actions for Legacy record" }));
  expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual(["View details"]);
  fireEvent.click(screen.getByRole("menuitem", { name: "View details" }));
  expect(screen.getByRole("dialog", { name: "Category details" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Close panel" })).toBeTruthy();
});
