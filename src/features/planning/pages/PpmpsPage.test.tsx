import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { expect, it, vi } from "vitest";

import PpmpsPage from "@/features/planning/pages/PpmpsPage";
import type { Ppmp } from "@/features/planning/types/ppmp";

const fixtures = vi.hoisted(() => ({
  fiscalYears: [
    {
      id: "fy-1",
      code: "FY-2026",
      name: "Fiscal Year 2026",
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      status: "Open",
      isActive: true,
      createdAtUtc: "2026-01-01T00:00:00Z",
      updatedAtUtc: "2026-01-01T00:00:00Z",
    },
  ],
  departments: [
    { id: "dept-1", code: "LAB", name: "Laboratory", isActive: true },
  ],
  ppmps: [
    {
      id: "ppmp-draft",
      fiscalYearId: "fy-1",
      departmentId: "dept-1",
      code: "PPMP-LAB-2026",
      description: "Laboratory procurement plan",
      status: "Draft",
      totalEstimatedBudget: 250,
      submittedAtUtc: null,
      approvedAtUtc: null,
      createdAtUtc: "2026-01-02T08:00:00Z",
      updatedAtUtc: "2026-01-02T08:00:00Z",
      items: [],
      approvalHistory: [],
    },
    {
      id: "ppmp-approved",
      fiscalYearId: "fy-1",
      departmentId: "dept-1",
      code: "PPMP-IT-2026",
      description: "Annual IT supplies",
      status: "Approved",
      totalEstimatedBudget: 1500,
      submittedAtUtc: "2026-01-03T08:00:00Z",
      approvedAtUtc: "2026-01-04T08:00:00Z",
      createdAtUtc: "2026-01-02T08:00:00Z",
      updatedAtUtc: "2026-01-04T08:00:00Z",
      items: [],
      approvalHistory: [],
    },
  ] satisfies Ppmp[],
}));

vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({
    hasPermission: (permission: string) =>
      [
        "planning.ppmp.read",
        "planning.ppmp.utilization.read",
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
}));

vi.mock("@/features/planning/hooks/use-ppmps", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/planning/hooks/use-ppmps")>()),
  usePpmps: () => ({
    data: fixtures.ppmps,
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/features/organization/departments/hooks/use-departments", () => ({
  useDepartments: () => ({
    data: fixtures.departments,
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    refetch: vi.fn(),
  }),
}));

function renderPage() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/planning/ppmps"]}>
        <Routes>
          <Route path="/planning/ppmps" element={<PpmpsPage />} />
          <Route
            path="/planning/ppmps/:ppmpId"
            element={<div>PPMP details route</div>}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

it("filters PPMPs by status and opens the row actions menu", () => {
  renderPage();

  expect(screen.getByText("PPMP-LAB-2026")).toBeTruthy();
  expect(screen.getByText("PPMP-IT-2026")).toBeTruthy();

  fireEvent.click(screen.getByRole("button", { name: "Approved 1" }));
  expect(screen.queryByText("PPMP-LAB-2026")).toBeNull();
  expect(screen.getByText("PPMP-IT-2026")).toBeTruthy();

  fireEvent.change(screen.getByRole("searchbox", { name: "Search PPMPs" }), {
    target: { value: "annual" },
  });
  expect(screen.getByText("PPMP-IT-2026")).toBeTruthy();

  fireEvent.click(
    screen.getByRole("button", {
      name: "Open menu actions for PPMP-IT-2026",
    }),
  );
  expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
    "View details",
    "View utilization",
  ]);

  fireEvent.click(screen.getByRole("menuitem", { name: "View details" }));
  expect(screen.getByText("PPMP details route")).toBeTruthy();
});

it("filters PPMPs by search text", () => {
  renderPage();

  fireEvent.change(screen.getByRole("searchbox", { name: "Search PPMPs" }), {
    target: { value: "supplies" },
  });
  expect(screen.queryByText("PPMP-LAB-2026")).toBeNull();
  expect(screen.getByText("PPMP-IT-2026")).toBeTruthy();
});
