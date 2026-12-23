import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import DashboardPage from "@/features/dashboard/pages/DashboardPage";
import { AuthContext } from "@/features/auth/hooks/auth-context";
import type { AuthContextValue } from "@/features/auth/hooks/auth-context";
import type {
  FulfillmentDashboard,
  FulfillmentDashboardInventory,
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

const defaultPermissions = [
  "fulfillment.read",
  "deliveries.read",
  "inventory.items.read",
  "inventory.stock.read",
  "requisitions.read",
];

function makeInventory(
  overrides: Partial<FulfillmentDashboardInventory> = {},
): FulfillmentDashboardInventory {
  return {
    totalItems: 120,
    totalStockBalances: 45,
    lowStockItems: 4,
    outOfStockItems: 2,
    totalQuantityOnHand: 780,
    recentStockMovements: [
      {
        transactionId: "transaction-1",
        inventoryItemId: "item-1",
        itemCode: "ITEM-001",
        itemName: "Ballpen",
        transactionType: "StockOut",
        quantity: 5,
        quantityBefore: 10,
        quantityAfter: 5,
        referenceNumber: "ISS-202612-0001",
        remarks: "Issued to Accounting",
        storageLocationCode: "A-01",
        storageLocationName: "Aisle 1",
        requisitionId: "requisition-1",
        requisitionNumber: "REQ-2026-001",
        createdAtUtc: "2026-12-12T09:00:00Z",
      },
      {
        transactionId: "transaction-2",
        inventoryItemId: "item-2",
        itemCode: "ITEM-002",
        itemName: "Paper",
        transactionType: "StockIn",
        quantity: 20,
        quantityBefore: 0,
        quantityAfter: 20,
        referenceNumber: "RECEIPT-001",
        remarks: null,
        storageLocationCode: "A-01",
        storageLocationName: "Aisle 1",
        requisitionId: null,
        requisitionNumber: null,
        createdAtUtc: "2026-12-11T09:00:00Z",
      },
    ],
    recentRequisitions: [
      {
        requisitionId: "requisition-1",
        requisitionNumber: "REQ-2026-001",
        departmentName: "Accounting",
        status: "Approved",
        requestedAtUtc: "2026-12-09T08:00:00Z",
        itemCount: 2,
        purpose: "Office supplies",
      },
    ],
    ...overrides,
  };
}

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
    inventory: makeInventory(),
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
      inventory: makeInventory(),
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

    // Scoped inventory and department analytics charts.
    expect(
      screen.getByRole("heading", { name: "Inventory insights" }),
    ).toBeTruthy();
    expect(screen.getByText("Stock health")).toBeTruthy();
    expect(screen.getByText("Stock movement volume")).toBeTruthy();
    expect(
      screen.getByRole("heading", {
        name: "Department fulfillment analytics",
      }),
    ).toBeTruthy();
    expect(screen.getByText("Requisition status mix")).toBeTruthy();
    expect(screen.getByText("Item issuance status")).toBeTruthy();
    expect(screen.getByText("Quantity fulfillment")).toBeTruthy();
    expect(screen.getByText("Delivery progress")).toBeTruthy();
    expect(screen.getByText("Healthy")).toBeTruthy();
    expect(screen.getByText("Fully issued")).toBeTruthy();
    expect(screen.getByText("Partially issued")).toBeTruthy();
    expect(screen.getByText("Not issued")).toBeTruthy();
    expect(screen.queryByText("Operations analytics")).toBeNull();
    expect(screen.queryByText("Requisition pipeline")).toBeNull();
    expect(screen.getByText("Related receiving discrepancies")).toBeTruthy();
    expect(screen.getByText("Open shortage")).toBeTruthy();
    expect(screen.getAllByText("Partially received").length).toBeGreaterThan(0);

    // Inventory metrics, scoped stock movements, and requisition activity.
    expect(screen.getByText("Total items")).toBeTruthy();
    expect(screen.getByText("Total stocks")).toBeTruthy();
    expect(screen.getByText("Low-stock items")).toBeTruthy();
    expect(screen.getByText("Out-of-stock items")).toBeTruthy();
    expect(
      screen.getByText("Consumed by requisition REQ-2026-001"),
    ).toBeTruthy();
    expect(screen.getByText("Recent transactions")).toBeTruthy();
    expect(screen.getByText("Office supplies")).toBeTruthy();

    // Removed placeholder and overloaded dashboard sections.
    expect(screen.queryByText("Workflow timings")).toBeNull();
    expect(screen.queryByText("Operational breakdown")).toBeNull();
    expect(screen.queryByText("API health card")).toBeNull();
    expect(screen.queryByText("API connection status")).toBeNull();
    expect(screen.queryByText("Quick access")).toBeNull();

    // No operational navigation links or global/operational statistics.
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByText("Fulfillment Queue")).toBeNull();
    expect(screen.queryByText("Global fulfillment operations")).toBeNull();
  });

  it("renders the processing operations dashboard with grouped statuses and workspaces", () => {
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
    expect(
      screen.getByRole("heading", { name: "Operations analytics" }),
    ).toBeTruthy();
    expect(screen.getByText("Requisition pipeline")).toBeTruthy();
    expect(screen.getByText("Item preparation")).toBeTruthy();
    expect(screen.getByText("Delivery pipeline")).toBeTruthy();
    expect(screen.getByText("Discrepancy status")).toBeTruthy();
    expect(screen.getByText("Stock health")).toBeTruthy();
    expect(screen.getByText("Stock movement volume")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Requisitions" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Fulfillment items" }),
    ).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Deliveries" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Receiving exceptions" }),
    ).toBeTruthy();
    expect(screen.getByText("Pending acceptance")).toBeTruthy();
    expect(screen.getByText("In progress")).toBeTruthy();
    expect(screen.getByText("Items ready for issuance")).toBeTruthy();
    expect(screen.getByText("Ready for dispatch")).toBeTruthy();
    expect(screen.getByText("Open discrepancies")).toBeTruthy();
    expect(screen.getByText("Recent fulfillment activity")).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Delivery workspace" }),
    ).toBeTruthy();
    expect(
      screen.getByText("Open the operational workspaces available to your role."),
    ).toBeTruthy();

    // Removed overloaded sections.
    expect(screen.queryByText("Workflow timings")).toBeNull();
    expect(screen.queryByText("Operational breakdown")).toBeNull();
    expect(screen.queryByText("API health card")).toBeNull();

    const hrefs = screen
      .getAllByRole("link")
      .map((link) => link.getAttribute("href"));

    expect(hrefs).toContain("/fulfillment");
    expect(hrefs).toContain("/fulfillment/processing");
    expect(hrefs).toContain("/fulfillment/dispatch");
    expect(hrefs).toContain("/fulfillment/receiving");
    expect(hrefs).toContain("/inventory/stock-movements");
    expect(hrefs).toContain("/requisitions");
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
    expect(hrefs).not.toContain("/inventory/stock-movements");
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
      inventory: makeInventory({
        totalItems: 250,
        totalStockBalances: 90,
        lowStockItems: 6,
        outOfStockItems: 3,
        totalQuantityOnHand: 1234,
      }),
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
    expect(
      screen.getByRole("heading", { name: "Operations analytics" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Inventory insights" }),
    ).toBeTruthy();
    expect(screen.getByText("Total items")).toBeTruthy();
    expect(screen.getByText("250")).toBeTruthy();
    expect(screen.getByText("Out-of-stock items")).toBeTruthy();
    expect(screen.getByText("Pending acceptance")).toBeTruthy();
    expect(screen.getByText("Completed requisitions")).toBeTruthy();
    expect(screen.queryByText("API health card")).toBeNull();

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

  it("renders safe empty states for charts when operational data is all zero", () => {
    dashboardState.data = makeDashboard({
      accessScope: "ProcessingDepartment",
      departmentId: "processing-department",
      inventory: makeInventory({
        totalItems: 0,
        totalStockBalances: 0,
        lowStockItems: 0,
        outOfStockItems: 0,
        totalQuantityOnHand: 0,
        recentStockMovements: [],
        recentRequisitions: [],
      }),
      operations: makeOperations({
        pendingAcceptance: 0,
        inProgress: 0,
        onHold: 0,
        completedFulfillments: 0,
        preparingDeliveries: 0,
        readyForDispatchDeliveries: 0,
        dispatchedDeliveries: 0,
        itemsBeingPrepared: 0,
        itemsAwaitingVerification: 0,
        itemsReadyForIssuance: 0,
        dispatchedAwaitingReceivingDeliveries: 0,
        partiallyReceivedDeliveries: 0,
        openDiscrepancies: 0,
        underReviewDiscrepancies: 0,
        resolvedDiscrepancies: 0,
      }),
    });

    renderDashboard();

    expect(screen.getByText("No inventory items to chart yet.")).toBeTruthy();
    expect(
      screen.getByText("No recent stock movements to chart yet."),
    ).toBeTruthy();
    expect(
      screen.getByText("No requisitions in the pipeline yet."),
    ).toBeTruthy();
    expect(screen.getByText("No items in preparation yet.")).toBeTruthy();
    expect(
      screen.getByText("No deliveries in the pipeline yet."),
    ).toBeTruthy();
    expect(
      screen.getByText("No receiving discrepancies recorded."),
    ).toBeTruthy();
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
