import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import DashboardPage from "@/features/dashboard/pages/DashboardPage";
import type { FulfillmentDashboard } from "@/features/fulfillment/types/fulfillment";

const dashboardState = vi.hoisted(() => ({
  data: undefined as FulfillmentDashboard | undefined,
  isPending: false,
  isError: false,
  error: null as unknown,
  refetch: vi.fn(),
}));

vi.mock("@/features/fulfillment/hooks/use-fulfillment", () => ({
  useFulfillmentDashboard: () => dashboardState,
}));

vi.mock("@/features/dashboard/components/ApiHealthCard", () => ({
  default: () => <section>API health card</section>,
}));

function makeDashboard(
  overrides: Partial<FulfillmentDashboard>,
): FulfillmentDashboard {
  return {
    accessScope: "RequestingDepartment",
    departmentId: "department-1",
    summary: {
      openRequisitions: 0,
      completedRequisitions: 0,
      openDeliveries: 0,
      dispatchedDeliveries: 0,
    },
    requisitions: [],
    deliveries: [],
    operations: null,
    ...overrides,
  };
}

function renderDashboard() {
  return render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  dashboardState.data = undefined;
  dashboardState.isPending = false;
  dashboardState.isError = false;
  dashboardState.error = null;
  dashboardState.refetch.mockReset();
});

describe("role-aware dashboard", () => {
  it("renders only read-only own-department progress for a requesting department", () => {
    dashboardState.data = makeDashboard({
      accessScope: "RequestingDepartment",
      departmentId: "requesting-department",
      summary: {
        openRequisitions: 1,
        completedRequisitions: 0,
        openDeliveries: 1,
        dispatchedDeliveries: 0,
      },
      requisitions: [
        {
          requisitionId: "requisition-1",
          requisitionNumber: "REQ-2026-001",
          fulfillmentStatus: "Accepted",
          finalApprovedAtUtc: "2026-12-09T08:00:00Z",
          itemCount: 2,
          approvedQuantity: 5,
          issuedQuantity: 0,
          receivedQuantity: 0,
        },
      ],
      deliveries: [
        {
          deliveryId: "delivery-1",
          requisitionId: "requisition-1",
          deliveryNumber: "DEL-2026-001",
          status: "Preparing",
          createdAtUtc: "2026-12-10T08:00:00Z",
          readyForDispatchAtUtc: null,
          dispatchedAtUtc: null,
        },
      ],
    });

    renderDashboard();

    expect(
      screen.getByRole("heading", { name: "Department dashboard" }),
    ).toBeTruthy();
    expect(screen.getAllByText("REQ-2026-001").length).toBeGreaterThan(0);
    expect(screen.getByText("DEL-2026-001")).toBeTruthy();
    expect(screen.getAllByText(/read-only/i).length).toBeGreaterThan(0);

    // No operational navigation links or global/operational statistics.
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByText("Operational breakdown")).toBeNull();
    expect(screen.queryByText("Fulfillment Queue")).toBeNull();
    expect(screen.queryByText("Global fulfillment operations")).toBeNull();
  });

  it("renders the processing operations dashboard with the four delivery pages", () => {
    dashboardState.data = makeDashboard({
      accessScope: "ProcessingDepartment",
      departmentId: "processing-department",
      summary: {
        openRequisitions: 4,
        completedRequisitions: 2,
        openDeliveries: 3,
        dispatchedDeliveries: 1,
      },
      operations: {
        pendingAcceptance: 2,
        inProgress: 2,
        onHold: 1,
        preparingDeliveries: 2,
        readyForDispatchDeliveries: 1,
        dispatchedDeliveries: 1,
      },
    });

    renderDashboard();

    expect(
      screen.getByRole("heading", { name: "Processing dashboard" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", {
        name: "Processing department operations",
      }),
    ).toBeTruthy();
    expect(screen.getByText("Pending acceptance")).toBeTruthy();
    expect(screen.getByText("Operational breakdown")).toBeTruthy();

    const hrefs = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));

    expect(hrefs).toContain("/fulfillment");
    expect(hrefs).toContain("/fulfillment/processing");
    expect(hrefs).toContain("/fulfillment/dispatch");
    expect(hrefs).toContain("/fulfillment/receiving");
  });

  it("keeps the global operational experience for a System Administrator", () => {
    dashboardState.data = makeDashboard({
      accessScope: "Global",
      departmentId: null,
      summary: {
        openRequisitions: 7,
        completedRequisitions: 3,
        openDeliveries: 5,
        dispatchedDeliveries: 4,
      },
      operations: {
        pendingAcceptance: 3,
        inProgress: 4,
        onHold: 1,
        preparingDeliveries: 3,
        readyForDispatchDeliveries: 2,
        dispatchedDeliveries: 4,
      },
    });

    renderDashboard();

    expect(
      screen.getByRole("heading", { name: "Inventory dashboard" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Global fulfillment operations" }),
    ).toBeTruthy();
    expect(screen.getByText("API health card")).toBeTruthy();

    const hrefs = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));

    expect(hrefs).toContain("/inventory/items");
    expect(hrefs).toContain("/fulfillment");
    expect(hrefs).toContain("/fulfillment/processing");
    expect(hrefs).toContain("/fulfillment/dispatch");
    expect(hrefs).toContain("/fulfillment/receiving");
  });

  it("shows a safe error state without operational links when the dashboard fails", () => {
    dashboardState.isError = true;
    dashboardState.error = new Error("network failure");

    renderDashboard();

    expect(screen.getByText("Unable to load dashboard")).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
    expect(dashboardState.refetch).not.toHaveBeenCalled();
  });
});
