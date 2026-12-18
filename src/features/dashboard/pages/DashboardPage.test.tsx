import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import DashboardPage from "@/features/dashboard/pages/DashboardPage";
import { AuthContext } from "@/features/auth/hooks/auth-context";
import type { AuthContextValue } from "@/features/auth/hooks/auth-context";
import type {
  FulfillmentDashboard,
  FulfillmentDashboardOperations,
  FulfillmentDashboardRequesting,
} from "@/features/fulfillment/types/fulfillment";

const dashboardState = vi.hoisted(() => ({
  data: undefined as FulfillmentDashboard | undefined,
  isPending: false,
  isFetching: false,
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

function encodeBase64Url(value: string): string {
  return btoa(value)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function makeToken(permissions: string[]): string {
  return `header.${encodeBase64Url(
    JSON.stringify({ permission: permissions }),
  )}.signature`;
}

const defaultPermissions = ["fulfillment.read", "deliveries.read"];

function makeOperations(
  overrides: Partial<FulfillmentDashboardOperations> = {},
): FulfillmentDashboardOperations {
  return {
    pendingAcceptance: 2,
    inProgress: 2,
    onHold: 1,
    preparingDeliveries: 2,
    readyForDispatchDeliveries: 1,
    dispatchedDeliveries: 1,
    acceptedFulfillmentRecords: 4,
    issuedFulfillmentRecords: 2,
    itemsBeingPrepared: 3,
    itemsAwaitingVerification: 1,
    itemsReadyForIssuance: 2,
    dispatchedAwaitingReceivingDeliveries: 1,
    partiallyReceivedDeliveries: 1,
    openDiscrepancies: 1,
    underReviewDiscrepancies: 1,
    resolvedDiscrepancies: 1,
    completedFulfillments: 2,
    timings: {
      approvalToAcceptance: { averageHours: 1.5, sampleCount: 2 },
      acceptanceToVerification: { averageHours: null, sampleCount: 0 },
      issuanceToDispatch: { averageHours: 0.5, sampleCount: 1 },
      dispatchToFirstReceiving: { averageHours: 2, sampleCount: 1 },
    },
    recentActivity: [
      {
        id: "event:accepted-1",
        activityType: "Accepted",
        requisitionId: "requisition-1",
        requisitionNumber: "REQ-2026-001",
        referenceNumber: null,
        occurredAtUtc: "2026-12-12T08:00:00Z",
      },
    ],
    ...overrides,
  };
}

function makeRequesting(
  overrides: Partial<FulfillmentDashboardRequesting> = {},
): FulfillmentDashboardRequesting {
  return {
    requisitionStatuses: [{ status: "Accepted", count: 1 }],
    itemCount: 2,
    itemsFullyIssued: 0,
    itemsPartiallyIssued: 1,
    itemsNotIssued: 1,
    approvedQuantity: 10,
    issuedQuantity: 4,
    receivedQuantity: 0,
    outstandingIssueQuantity: 6,
    outstandingReceiptQuantity: 4,
    dispatchedDeliveries: 1,
    receivedDeliveries: 0,
    partiallyReceivedDeliveries: 1,
    outstandingDeliveries: 1,
    openDiscrepancies: 1,
    underReviewDiscrepancies: 0,
    resolvedDiscrepancies: 0,
    discrepancies: [],
    ...overrides,
  };
}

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
    requesting: null,
    ...overrides,
  };
}

function renderDashboard(permissions: string[] = defaultPermissions) {
  const value: AuthContextValue = {
    user: {
      id: "user-1",
      employeeId: "employee-1",
      userName: "tester",
      email: "tester@example.com",
    },
    accessToken: makeToken(permissions),
    isAuthenticated: true,
    isInitializing: false,
    login: vi.fn(),
    logout: vi.fn(),
  };

  return render(
    <MemoryRouter>
      <AuthContext.Provider value={value}>
        <DashboardPage />
      </AuthContext.Provider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  dashboardState.data = undefined;
  dashboardState.isPending = false;
  dashboardState.isFetching = false;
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
          status: "Dispatched",
          createdAtUtc: "2026-12-10T08:00:00Z",
          readyForDispatchAtUtc: null,
          dispatchedAtUtc: "2026-12-11T08:00:00Z",
          receivingStatus: "PartiallyReceived",
        },
      ],
      requesting: makeRequesting({
        requisitionStatuses: [{ status: "Accepted", count: 1 }],
        openDiscrepancies: 1,
        discrepancies: [
          {
            discrepancyId: "discrepancy-1",
            deliveryId: "delivery-1",
            deliveryNumber: "DEL-2026-001",
            requisitionNumber: "REQ-2026-001",
            type: "MissingQuantity",
            status: "Open",
            discrepancyQuantity: 1,
            description: "Open shortage",
            recordedAtUtc: "2026-12-12T08:00:00Z",
            resolvedAtUtc: null,
          },
        ],
      }),
    });

    renderDashboard();

    expect(
      screen.getByRole("heading", { name: "Department dashboard" }),
    ).toBeTruthy();
    expect(screen.getAllByText("REQ-2026-001").length).toBeGreaterThan(0);
    expect(screen.getAllByText("DEL-2026-001").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/read-only/i).length).toBeGreaterThan(0);
    expect(screen.getByText("Requisition progress")).toBeTruthy();
    expect(
      screen.getByText("Issued progress and outstanding quantities"),
    ).toBeTruthy();
    expect(screen.getByText("Related receiving discrepancies")).toBeTruthy();
    expect(screen.getByText("Open shortage")).toBeTruthy();
    expect(screen.getAllByText("Partially received").length).toBeGreaterThan(0);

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
      operations: makeOperations(),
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
    expect(screen.getByText("Pending Fulfillment")).toBeTruthy();
    expect(screen.getByText("In Progress")).toBeTruthy();
    expect(screen.getByText("Ready for Issuance")).toBeTruthy();
    expect(screen.getByText("Ready for Dispatch")).toBeTruthy();
    expect(screen.getByText("Awaiting Receiving")).toBeTruthy();
    expect(screen.getByText("Open Exceptions")).toBeTruthy();
    expect(screen.getByText("Completed Fulfillment")).toBeTruthy();
    expect(screen.getByText("Workflow timings")).toBeTruthy();
    expect(screen.getByText("Recent fulfillment activity")).toBeTruthy();
    expect(screen.getAllByText("1.50 hrs").length).toBeGreaterThan(0);

    const hrefs = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));

    expect(hrefs).toContain("/fulfillment");
    expect(hrefs).toContain("/fulfillment/processing");
    expect(hrefs).toContain("/fulfillment/dispatch");
    expect(hrefs).toContain("/fulfillment/receiving");
  });

  it("hides operational workspace links the user is not authorized to open", () => {
    dashboardState.data = makeDashboard({
      accessScope: "ProcessingDepartment",
      departmentId: "processing-department",
      operations: makeOperations(),
    });

    renderDashboard(["fulfillment.read"]);

    const hrefs = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));

    expect(hrefs).toContain("/fulfillment");
    expect(hrefs).toContain("/fulfillment/processing");
    expect(hrefs).toContain("/fulfillment/receiving");
    expect(hrefs).not.toContain("/fulfillment/dispatch");
    expect(screen.queryByText("Delivery Dispatch")).toBeNull();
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
      operations: makeOperations({
        pendingAcceptance: 3,
        inProgress: 4,
        onHold: 1,
        preparingDeliveries: 3,
        readyForDispatchDeliveries: 2,
        dispatchedDeliveries: 4,
        completedFulfillments: 3,
      }),
    });

    renderDashboard();

    expect(
      screen.getByRole("heading", { name: "Inventory dashboard" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Global fulfillment operations" }),
    ).toBeTruthy();
    expect(screen.getByText("API health card")).toBeTruthy();
    expect(screen.getByText("Pending Fulfillment")).toBeTruthy();
    expect(screen.getByText("Completed Fulfillment")).toBeTruthy();

    const hrefs = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));

    expect(hrefs).toContain("/inventory/items");
    expect(hrefs).toContain("/fulfillment");
    expect(hrefs).toContain("/fulfillment/processing");
    expect(hrefs).toContain("/fulfillment/dispatch");
    expect(hrefs).toContain("/fulfillment/receiving");
  });

  it("refreshes the dashboard on demand and exposes a refreshing state", () => {
    dashboardState.data = makeDashboard({
      accessScope: "RequestingDepartment",
      departmentId: "requesting-department",
      requesting: makeRequesting(),
    });

    const { rerender } = renderDashboard();

    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(dashboardState.refetch).toHaveBeenCalledTimes(1);

    dashboardState.isFetching = true;
    const value: AuthContextValue = {
      user: {
        id: "user-1",
        employeeId: "employee-1",
        userName: "tester",
        email: "tester@example.com",
      },
      accessToken: makeToken(defaultPermissions),
      isAuthenticated: true,
      isInitializing: false,
      login: vi.fn(),
      logout: vi.fn(),
    };

    rerender(
      <MemoryRouter>
        <AuthContext.Provider value={value}>
          <DashboardPage />
        </AuthContext.Provider>
      </MemoryRouter>,
    );

    const refreshing = screen.getByRole("button", { name: "Refreshing..." });
    expect((refreshing as HTMLButtonElement).disabled).toBe(true);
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
