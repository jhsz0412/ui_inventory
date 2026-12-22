import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import FiscalYearsPage from "@/features/planning/pages/FiscalYearsPage";

const fixtures = vi.hoisted(() => ({
  fiscalYears: [
    {
      id: "fy-open",
      code: "FY-2026",
      name: "Fiscal Year 2026",
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      status: "Open",
      isActive: true,
      createdAtUtc: "2026-01-01T00:00:00Z",
      updatedAtUtc: "2026-01-01T00:00:00Z",
    },
    {
      id: "fy-closed",
      code: "FY-2025",
      name: "Fiscal Year 2025",
      startDate: "2025-01-01",
      endDate: "2025-12-31",
      status: "Closed",
      isActive: false,
      createdAtUtc: "2025-01-01T00:00:00Z",
      updatedAtUtc: "2025-01-01T00:00:00Z",
    },
  ],
}));

vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({
    hasPermission: (permission: string) =>
      [
        "planning.fiscal-years.read",
        "planning.fiscal-years.create",
        "planning.fiscal-years.update",
        "planning.fiscal-years.delete",
      ].includes(permission),
  }),
}));

vi.mock("@/features/planning/hooks/use-fiscal-years", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/planning/hooks/use-fiscal-years")>()),
  useFiscalYears: () => ({
    data: fixtures.fiscalYears,
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    refetch: vi.fn(),
  }),
  useFiscalYear: (id: string) => ({
    data: fixtures.fiscalYears.find((fiscalYear) => fiscalYear.id === id),
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

it("filters by status and opens fiscal year details in a side panel", () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <FiscalYearsPage />
    </QueryClientProvider>,
  );

  expect(screen.getByText("FY-2026")).toBeTruthy();
  expect(screen.getByText("FY-2025")).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Closed 1" }));
  expect(screen.queryByText("FY-2026")).toBeNull();
  expect(screen.getByText("FY-2025")).toBeTruthy();

  fireEvent.click(
    screen.getByRole("button", {
      name: "Open menu actions for Fiscal Year 2025",
    }),
  );
  expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
    "View details",
    "Edit fiscal year",
    "Open fiscal year",
    "Delete fiscal year",
  ]);

  fireEvent.click(screen.getByRole("menuitem", { name: "View details" }));
  expect(
    screen.getByRole("dialog", { name: "Fiscal year details" }),
  ).toBeTruthy();
  expect(screen.getByRole("button", { name: "Close panel" })).toBeTruthy();
});
