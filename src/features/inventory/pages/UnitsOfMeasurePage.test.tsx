import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import UnitsOfMeasurePage from "@/features/inventory/pages/UnitsOfMeasurePage";

const records = vi.hoisted(() => [
  { id: "1", name: "Piece", code: "PCS", isActive: true },
  { id: "2", name: "Legacy record", code: "OLD", isActive: false },
]);

vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({ hasPermission: (permission: string) => permission === "inventory.units.read" }),
}));

vi.mock("@/features/inventory/hooks/use-units-of-measure", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/features/inventory/hooks/use-units-of-measure")>(),
  useUnitsOfMeasure: () => ({
    data: records,
    isPending: false,
    isSuccess: true,
    isError: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
  useUnitOfMeasure: (id: string) => ({
    data: records.find((record) => record.id === id),
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

it("filters units of measure by status and opens a read-only details panel", () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <UnitsOfMeasurePage />
    </QueryClientProvider>,
  );

  fireEvent.click(screen.getByRole("button", { name: "Inactive 1" }));
  expect(screen.queryByText("Piece")).toBeNull();
  expect(screen.getByText("Legacy record")).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Open menu actions for Legacy record" }));
  expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual(["View details"]);
  fireEvent.click(screen.getByRole("menuitem", { name: "View details" }));
  expect(screen.getByRole("dialog", { name: "Unit of measure details" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Close panel" })).toBeTruthy();
});
