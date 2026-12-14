import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import RequisitionIssuancesPanel from "@/features/requisitions/components/RequisitionIssuancesPanel";
import type { Requisition } from "@/features/requisitions/types/requisition";
import type { RequisitionIssuanceSummary } from "@/features/requisitions/types/issuance";

const permissionState = vi.hoisted(() => ({
  permissions: new Set<string>(),
}));

const issuanceState = vi.hoisted<{
  data: RequisitionIssuanceSummary[] | undefined;
  isPending: boolean;
  isError: boolean;
  error: unknown;
}>(() => ({
  data: [],
  isPending: false,
  isError: false,
  error: null,
}));

const baseRequisition: Requisition = {
  id: "req-1",
  requisitionNumber: "RIS-2026-0001",
  requestedByEmployeeId: "employee-1",
  departmentId: "dept-1",
  fiscalYearId: "fy-1",
  requestedAtUtc: "2026-01-02T08:00:00Z",
  purpose: "Laboratory supplies",
  status: "Approved",
  items: [
    {
      id: "req-item-1",
      ppmpItemId: "ppmp-item-1",
      inventoryItemId: "item-1",
      quantityRequested: 10,
      fulfilledQuantity: 0,
      estimatedUnitCost: 25,
      notes: null,
      stockNumber: "000123",
      itemName: "Flour",
      unitOfMeasure: "Kilogram",
      unitOfMeasureCode: "kg",
      remainingQuantity: 10,
    },
  ],
  receivedByEmployeeId: null,
  requestedBy: null,
  receivedBy: null,
  department: null,
  fiscalYear: null,
  responsibilityCenterCode: null,
  approval: null,
  issuedBy: null,
};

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

vi.mock("@/features/requisitions/hooks/use-requisitions", () => ({
  useRequisitionIssuances: () => ({
    ...issuanceState,
    isFetching: false,
    refetch: vi.fn(),
  }),
}));

beforeEach(() => {
  permissionState.permissions = new Set<string>();
  issuanceState.data = [];
  issuanceState.isPending = false;
  issuanceState.isError = false;
  issuanceState.error = null;
});

describe("RequisitionIssuancesPanel warehouse actions", () => {
  it("hides the issue action from a read-only user", () => {
    permissionState.permissions = new Set([
      "requisitions.read",
      "requisitions.issuances.read",
    ]);

    render(<RequisitionIssuancesPanel requisition={baseRequisition} />);

    expect(screen.queryByRole("button", { name: /issue items/i })).toBeNull();
  });

  it("offers issuing for an approved requisition with requisitions.issue", () => {
    permissionState.permissions = new Set([
      "requisitions.read",
      "requisitions.issuances.read",
      "requisitions.issue",
    ]);

    render(<RequisitionIssuancesPanel requisition={baseRequisition} />);

    expect(screen.getByRole("button", { name: /issue items/i })).toBeTruthy();
  });

  it("offers issuing while fulfillment is in progress", () => {
    permissionState.permissions = new Set([
      "requisitions.read",
      "requisitions.issuances.read",
      "requisitions.issue",
    ]);

    render(
      <RequisitionIssuancesPanel
        requisition={{
          ...baseRequisition,
          status: "FulfillmentInProgress",
          items: [
            { ...baseRequisition.items[0], fulfilledQuantity: 4, remainingQuantity: 6 },
          ],
        }}
      />,
    );

    expect(screen.getByRole("button", { name: /issue items/i })).toBeTruthy();
  });

  it("hides issuing for a draft requisition", () => {
    permissionState.permissions = new Set([
      "requisitions.read",
      "requisitions.issuances.read",
      "requisitions.issue",
    ]);

    render(
      <RequisitionIssuancesPanel
        requisition={{ ...baseRequisition, status: "Draft" }}
      />,
    );

    expect(screen.queryByRole("button", { name: /issue items/i })).toBeNull();
  });

  it("hides issuing when every item is already fulfilled", () => {
    permissionState.permissions = new Set([
      "requisitions.read",
      "requisitions.issuances.read",
      "requisitions.issue",
    ]);

    render(
      <RequisitionIssuancesPanel
        requisition={{
          ...baseRequisition,
          status: "FulfillmentInProgress",
          items: [
            { ...baseRequisition.items[0], fulfilledQuantity: 10, remainingQuantity: 0 },
          ],
        }}
      />,
    );

    expect(screen.queryByRole("button", { name: /issue items/i })).toBeNull();
  });

  it("explains the missing permission instead of requesting issuances", () => {
    permissionState.permissions = new Set(["requisitions.read"]);

    render(<RequisitionIssuancesPanel requisition={baseRequisition} />);

    expect(
      screen.getByText(/requires the requisitions\.issuances\.read permission/i),
    ).toBeTruthy();
  });

  it("shows an empty state when no issuance exists", () => {
    permissionState.permissions = new Set([
      "requisitions.read",
      "requisitions.issuances.read",
    ]);

    render(<RequisitionIssuancesPanel requisition={baseRequisition} />);

    expect(screen.getByText("No warehouse issuance yet")).toBeTruthy();
  });

  it("renders the issuance records returned by the backend", () => {
    permissionState.permissions = new Set([
      "requisitions.read",
      "requisitions.issuances.read",
    ]);
    issuanceState.data = [
      {
        id: "issuance-1",
        issuanceNumber: "RIS-ISS-2026-0001",
        requisitionId: "req-1",
        issuedByEmployeeId: "employee-2",
        issuedAtUtc: "2026-02-01T09:00:00Z",
        status: "Issued",
        remarks: "Partial issuance",
        createdAtUtc: "2026-02-01T09:00:00Z",
        items: [
          {
            id: "issuance-item-1",
            requisitionItemId: "req-item-1",
            inventoryItemId: "item-1",
            storageLocationId: "location-1",
            quantityIssued: 4,
          },
        ],
      },
    ];

    render(<RequisitionIssuancesPanel requisition={baseRequisition} />);

    expect(screen.getByText("RIS-ISS-2026-0001")).toBeTruthy();
    expect(screen.getByText("Issued")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /view issuance RIS-ISS-2026-0001/i }),
    ).toBeTruthy();
  });
});
