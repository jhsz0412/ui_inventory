import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";

import FulfillmentProcessingPage from "@/features/fulfillment/pages/FulfillmentProcessingPage";
import type {
  FulfillmentDetails,
  FulfillmentQueueItem,
} from "@/features/fulfillment/types/fulfillment";
import { ApiError } from "@/services/api-error";

const permissionState = vi.hoisted(() => ({
  permissions: new Set<string>(),
}));

const ids = vi.hoisted(() => ({
  requisition: "11111111-1111-4111-8111-111111111111",
  fulfillment: "22222222-2222-4222-8222-222222222222",
  requisitionItem: "33333333-3333-4333-8333-333333333333",
  inventoryItem: "44444444-4444-4444-8444-444444444444",
  warehouse: "55555555-5555-4555-8555-555555555555",
  location: "66666666-6666-4666-8666-666666666666",
  employee: "77777777-7777-4777-8777-777777777777",
  department: "88888888-8888-4888-8888-888888888888",
  picking: "99999999-9999-4999-8999-999999999999",
  package: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  packageItem: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  issuance: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
  approvalStep: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
}));

const queryState = vi.hoisted<{
  queue: Record<string, unknown>;
  details: Record<string, unknown>;
}>(() => ({ queue: {}, details: {} }));

vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({
    permissions: permissionState.permissions,
    hasPermission: (permission: string) =>
      permissionState.permissions.has(permission),
    hasAnyPermission: (required: readonly string[]) =>
      required.some((permission) =>
        permissionState.permissions.has(permission),
      ),
    hasAllPermissions: (required: readonly string[]) =>
      required.every((permission) =>
        permissionState.permissions.has(permission),
      ),
  }),
}));

vi.mock("@/features/fulfillment/api/fulfillment-api", () => ({
  acceptFulfillment: vi.fn(),
  allocateFulfillmentItem: vi.fn(),
  createFulfillmentPackage: vi.fn(),
  holdFulfillment: vi.fn(),
  issueFulfillment: vi.fn(),
  prepareFulfillmentItem: vi.fn(),
  resumeFulfillment: vi.fn(),
  verifyFulfillment: vi.fn(),
}));

vi.mock("@/features/fulfillment/hooks/use-fulfillment", () => ({
  fulfillmentQueryKey: ["fulfillment"],
  useFulfillmentQueue: () => queryState.queue,
  useFulfillment: () => queryState.details,
  useFulfillmentWarehouses: () => ({
    data: [],
    isPending: false,
    isError: false,
    isSuccess: true,
  }),
  useFulfillmentStorageLocations: () => ({
    data: [],
    isPending: false,
    isError: false,
    isSuccess: true,
  }),
  useFulfillmentAvailability: () => ({
    data: undefined,
    isPending: false,
    isError: false,
    isSuccess: false,
  }),
  useFulfillmentPickingDocument: () => ({
    data: undefined,
    isPending: false,
    isError: false,
  }),
  useFulfillmentPackingDocument: () => ({
    data: undefined,
    isPending: false,
    isError: false,
  }),
}));

function successQuery<T>(data: T) {
  return {
    data,
    isPending: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  };
}

const queueRow: FulfillmentQueueItem = {
  requisitionId: ids.requisition,
  requisitionNumber: "CS-26-12-001",
  requestingDepartmentId: ids.department,
  requestingDepartmentCode: "ACC",
  requestingDepartmentName: "Accounting",
  requestedByEmployeeId: ids.employee,
  requestedByEmployeeName: "Maria Santos",
  requestedAtUtc: "2026-12-10T08:00:00Z",
  finalApprovedAtUtc: "2026-12-11T08:00:00Z",
  itemCount: 1,
  fulfillmentStatus: "Accepted",
  fulfillmentId: ids.fulfillment,
  acceptedByEmployeeId: ids.employee,
  acceptedByEmployeeName: "Ana Reyes",
  acceptedAtUtc: "2026-12-12T08:00:00Z",
  processingEmployeeId: ids.employee,
  processingEmployeeName: "Ana Reyes",
  itemsPrepared: 1,
  itemsFullyPrepared: 0,
  totalPreparedQuantity: 4,
  totalApprovedQuantity: 10,
};

const details: FulfillmentDetails = {
  fulfillmentId: ids.fulfillment,
  requisitionId: ids.requisition,
  requisitionNumber: "CS-26-12-001",
  requestingDepartmentId: ids.department,
  requestingDepartmentCode: "ACC",
  requestingDepartmentName: "Accounting",
  requestedByEmployeeId: ids.employee,
  requestedByEmployeeName: "Maria Santos",
  requestedAtUtc: "2026-12-10T08:00:00Z",
  purpose: "Office supplies",
  finalApprovedAtUtc: "2026-12-11T08:00:00Z",
  fulfillmentStatus: "ReadyForRelease",
  acceptedByEmployeeId: ids.employee,
  acceptedByEmployeeName: "Ana Reyes",
  acceptedAtUtc: "2026-12-12T08:00:00Z",
  processingEmployeeId: ids.employee,
  processingEmployeeName: "Ana Reyes",
  isVerified: true,
  verifiedByEmployeeId: ids.employee,
  verifiedAtUtc: "2026-12-12T09:00:00Z",
  receivedByEmployeeId: null,
  lastReceivedAtUtc: null,
  completedAtUtc: null,
  holdReason: null,
  approval: {
    isCompleted: true,
    isRejected: false,
    completedAtUtc: "2026-12-11T08:00:00Z",
    steps: [
      {
        sequenceOrder: 1,
        approverEmployeeId: ids.employee,
        approverEmployeeName: "Ana Reyes",
        status: "Approved",
        actedAtUtc: "2026-12-11T08:00:00Z",
        comments: null,
      },
    ],
  },
  items: [
    {
      fulfillmentItemId: ids.requisitionItem,
      requisitionItemId: ids.requisitionItem,
      inventoryItemId: ids.inventoryItem,
      stockNumber: "000001",
      itemName: "Ballpen",
      unitOfMeasure: "Pieces",
      approvedQuantity: 10,
      allocatedQuantity: 4,
      preparedQuantity: 4,
      packedQuantity: 4,
      issuedQuantity: 0,
      receivedQuantity: 0,
      outstandingQuantity: 10,
      remainingToAllocateQuantity: 6,
      remainingToPrepareQuantity: 0,
      remainingToPackQuantity: 0,
      preparedNotIssuedQuantity: 4,
      packedNotIssuedQuantity: 4,
      outstandingToReceiveQuantity: 0,
      availableQuantity: 8,
      warehouseId: ids.warehouse,
      warehouseCode: "WH-001",
      warehouseName: "Main Warehouse",
      storageLocationId: ids.location,
      storageLocationCode: "A-01",
      storageLocationName: "Aisle 1",
    },
  ],
  pickingRecords: [
    {
      pickingRecordId: ids.picking,
      requisitionItemId: ids.requisitionItem,
      inventoryItemId: ids.inventoryItem,
      stockNumber: "000001",
      itemName: "Ballpen",
      unitOfMeasure: "Pieces",
      warehouseId: ids.warehouse,
      warehouseCode: "WH-001",
      warehouseName: "Main Warehouse",
      storageLocationId: ids.location,
      storageLocationCode: "A-01",
      storageLocationName: "Aisle 1",
      quantityPicked: 4,
      pickedByEmployeeId: ids.employee,
      pickedByEmployeeName: "Ana Reyes",
      remarks: "Pick from aisle 1",
      pickedAtUtc: "2026-12-12T08:30:00Z",
    },
  ],
  packages: [
    {
      packageId: ids.package,
      packageNumber: "PKG-001",
      packedByEmployeeId: ids.employee,
      packedByEmployeeName: "Ana Reyes",
      remarks: null,
      packedAtUtc: "2026-12-12T08:45:00Z",
      items: [
        {
          packageItemId: ids.packageItem,
          requisitionItemId: ids.requisitionItem,
          inventoryItemId: ids.inventoryItem,
          stockNumber: "000001",
          itemName: "Ballpen",
          unitOfMeasure: "Pieces",
          quantityPacked: 4,
        },
      ],
    },
  ],
  events: [],
  issuances: [
    {
      issuanceId: ids.issuance,
      issuanceNumber: "ISS-202612-0001",
      issuedAtUtc: "2026-12-12T10:00:00Z",
      status: "Issued",
      remarks: null,
      lines: [],
    },
  ],
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/fulfillment/processing"]}>
        <FulfillmentProcessingPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  permissionState.permissions = new Set([
    "fulfillment.read",
    "fulfillment.prepare",
    "fulfillment.verify",
    "fulfillment.issue",
  ]);
  queryState.queue = successQuery([queueRow]);
  queryState.details = successQuery(details);
});

describe("FulfillmentProcessingPage", () => {
  it("shows requisition progress, picking, packages, verification, and issuance", () => {
    renderPage();

    expect(screen.getAllByText("CS-26-12-001").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Ballpen").length).toBeGreaterThan(0);
    expect(screen.getByText("PKG-001")).toBeTruthy();
    expect(screen.getByText("ISS-202612-0001")).toBeTruthy();
    expect(screen.getByText(/Pick from aisle 1/)).toBeTruthy();
    expect(screen.getAllByText("Main Warehouse").length).toBeGreaterThan(0);
    expect(screen.getByText(/Verified on/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /issue inventory/i }));
    expect(
      screen.getByRole("heading", { name: "Formal issuance" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /confirm formal issuance/i }),
    ).toBeTruthy();
  });

  it("validates that allocation cannot exceed the remaining approved quantity", () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: /^allocate$/i }));

    const input = screen.getByLabelText(/quantity to allocate/i);
    fireEvent.change(input, { target: { value: "7" } });

    expect(
      screen.getByText(
        /quantity must be greater than zero and cannot exceed the remaining approved quantity/i,
      ),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("button", { name: /save allocation/i })
        .hasAttribute("disabled"),
    ).toBe(true);
  });

  it("shows an access message when the processing queue is forbidden", () => {
    queryState.queue = {
      data: undefined,
      isPending: false,
      isError: true,
      error: new ApiError("Forbidden", 403),
      refetch: vi.fn(),
    };

    renderPage();

    expect(
      screen.getByText("You do not have processing department access"),
    ).toBeTruthy();
  });
});
