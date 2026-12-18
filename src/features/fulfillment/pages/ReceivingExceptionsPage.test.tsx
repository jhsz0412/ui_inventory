import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ReceivingExceptionsPage from "@/features/fulfillment/pages/ReceivingExceptionsPage";
import type { ReceivingDeliveryDetails } from "@/features/fulfillment/types/receiving";
import { ApiError } from "@/services/api-error";

const api = vi.hoisted(() => ({
  getReceivingDeliveries: vi.fn(), getReceivingDelivery: vi.fn(), getReceivingEmployees: vi.fn(),
  recordDeliveryReceipt: vi.fn(), recordReceivingException: vi.fn(), recordReceivingReturn: vi.fn(),
  reviewReceivingException: vi.fn(), resolveReceivingException: vi.fn(),
}));
vi.mock("@/features/fulfillment/api/receiving-api", () => api);
vi.mock("@/features/fulfillment/hooks/use-fulfillment", () => ({
  fulfillmentQueryKey: ["fulfillment"],
  useFulfillmentWarehouses: () => ({ data: [{ warehouseId: "wh-1", name: "Central", isActive: true }] }),
  useFulfillmentStorageLocations: (warehouseId: string | null) => ({
    data: warehouseId ? [{ storageLocationId: "location-1", name: "Returns shelf", isActive: true }] : [],
  }),
}));
vi.mock("@/features/auth/hooks/use-auth", () => ({ useAuth: () => ({ user: { id: "processing" } }) }));
vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({ hasPermission: () => true }),
}));

const details: ReceivingDeliveryDetails = {
  delivery: {
    id: "delivery-1", deliveryNumber: "DEL-001", requisitionId: "ris-1", requisitionNumber: "RIS-123",
    requestingDepartment: "Engineering", fulfillmentId: "fulfillment-1", dispatchedAtUtc: "2026-12-18T00:00:00Z",
    status: "PartiallyReceived", expectedQuantity: 10, receivedQuantity: 4, remainingQuantity: 6,
    openExceptions: 0, underReviewExceptions: 0, resolvedExceptions: 0,
  },
  issuanceId: "issuance-id", issuanceNumber: "ISS-001",
  items: [{
    id: "line-1", inventoryItemId: "paper-id", itemName: "Paper", unitOfMeasure: "reams",
    storageLocationCode: "A01", expectedQuantity: 10, receivedQuantity: 4, remainingQuantity: 6, returnedQuantity: 0,
  }],
  receipts: [], exceptions: [], returns: [],
};

beforeEach(() => {
  vi.resetAllMocks();
  api.getReceivingDeliveries.mockResolvedValue([details.delivery]);
  api.getReceivingDelivery.mockResolvedValue(details);
  api.getReceivingEmployees.mockResolvedValue([
    { id: "receiver-1", name: "Maria Santos", departmentId: "department-1", department: "Engineering" },
  ]);
});

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter><ReceivingExceptionsPage /></MemoryRouter></QueryClientProvider>);
}

async function openDelivery() {
  fireEvent.click(await screen.findByRole("button", { name: "Open DEL-001" }));
  return await screen.findByRole("dialog");
}

describe("Receiving & Exceptions", () => {
  it("shows Forbidden for a requesting department and hides operational actions", async () => {
    api.getReceivingDeliveries.mockRejectedValue(new ApiError("Forbidden", 403));
    renderPage();

    expect(await screen.findByText("You do not have permission to view this page")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /open/i })).toBeNull();
    expect(api.getReceivingDelivery).not.toHaveBeenCalled();
  });

  it("filters dispatched deliveries by receiving status and requisition number", async () => {
    renderPage();
    expect(await screen.findByText("DEL-001")).toBeTruthy();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "RIS-123" } });
    expect(screen.getByText("DEL-001")).toBeTruthy();

    fireEvent.change(screen.getByRole("combobox", { name: "Receiving status" }), { target: { value: "Received" } });
    expect(screen.getByText("No deliveries match these filters.")).toBeTruthy();
  });

  it("validates quantity and persists a partial receipt with the selected employee", async () => {
    api.recordDeliveryReceipt.mockResolvedValue(details);
    renderPage();
    const dialog = within(await openDelivery());
    fireEvent.click(await dialog.findByRole("button", { name: "Record receipt" }));
    await dialog.findByRole("option", { name: "Maria Santos · Engineering" });
    fireEvent.change(dialog.getByLabelText("Actual receiving employee"), { target: { value: "receiver-1" } });
    fireEvent.change(dialog.getByLabelText("Receive Paper · A01"), { target: { value: "7" } });
    fireEvent.click(dialog.getByRole("button", { name: "Confirm receipt" }));
    expect(await dialog.findByRole("alert")).toBeTruthy();
    expect(api.recordDeliveryReceipt).not.toHaveBeenCalled();

    fireEvent.change(dialog.getByLabelText("Receive Paper · A01"), { target: { value: "2" } });
    fireEvent.change(dialog.getByLabelText("Receiving remarks"), { target: { value: "Second batch" } });
    fireEvent.click(dialog.getByRole("button", { name: "Confirm receipt" }));

    expect(await dialog.findByText("Receipt recorded.")).toBeTruthy();
    expect(api.recordDeliveryReceipt).toHaveBeenCalledWith("delivery-1", {
      requestId: expect.any(String), receivedByEmployeeId: "receiver-1",
      items: [{ deliveryItemId: "line-1", quantityReceived: 2 }], remarks: "Second batch",
    });
  });

  it("requires a separate confirmation and defaults to a physical return without restocking", async () => {
    api.recordReceivingReturn.mockResolvedValue(details);
    renderPage();
    const dialog = within(await openDelivery());
    fireEvent.click(await dialog.findByRole("button", { name: "Record return" }));
    fireEvent.change(dialog.getByLabelText("Return quantity"), { target: { value: "1" } });
    fireEvent.change(dialog.getByLabelText("Return reason"), { target: { value: "Damaged in transit" } });
    fireEvent.click(dialog.getByRole("button", { name: "Review return" }));

    expect(await dialog.findByText(/Available stock stays unchanged/)).toBeTruthy();
    expect(api.recordReceivingReturn).not.toHaveBeenCalled();
    fireEvent.click(dialog.getByRole("button", { name: "Confirm return" }));

    expect(await dialog.findByText("Return recorded.")).toBeTruthy();
    expect(api.recordReceivingReturn).toHaveBeenCalledWith("delivery-1", expect.objectContaining({
      deliveryItemId: "line-1", quantity: 1, reason: "Damaged in transit", storageLocationId: null, restoreStock: false,
    }));
  });

  it("sends an explicit stock restoration only after choosing a warehouse location and confirming", async () => {
    api.recordReceivingReturn.mockResolvedValue(details);
    renderPage();
    const dialog = within(await openDelivery());
    fireEvent.click(await dialog.findByRole("button", { name: "Record return" }));
    fireEvent.change(dialog.getByLabelText("Return quantity"), { target: { value: "1" } });
    fireEvent.change(dialog.getByLabelText("Return reason"), { target: { value: "Unopened package" } });
    fireEvent.click(dialog.getByRole("checkbox", { name: /Restore stock/ }));
    fireEvent.click(dialog.getByRole("button", { name: "Review return" }));
    expect(await dialog.findByText("Select a storage location to restore stock.")).toBeTruthy();

    fireEvent.change(dialog.getByLabelText("Return warehouse"), { target: { value: "wh-1" } });
    fireEvent.change(dialog.getByLabelText("Return storage location"), { target: { value: "location-1" } });
    fireEvent.click(dialog.getByRole("button", { name: "Review return" }));
    expect(await dialog.findByText(/audited stock receipt/)).toBeTruthy();
    expect(api.recordReceivingReturn).not.toHaveBeenCalled();
    fireEvent.click(dialog.getByRole("button", { name: "Confirm return" }));
    expect(await dialog.findByText("Return recorded.")).toBeTruthy();
    expect(api.recordReceivingReturn).toHaveBeenCalledWith("delivery-1",
      expect.objectContaining({ storageLocationId: "location-1", restoreStock: true }));
  });

  it("shows a discrepancy report from persisted details and submits an explicit resolution", async () => {
    const withException: ReceivingDeliveryDetails = {
      ...details,
      exceptions: [{
        id: "exception-1", deliveryItemId: "line-1", type: "MissingQuantity", status: "UnderReview",
        expectedQuantity: 10, receivedQuantity: 4, discrepancyQuantity: 6, description: "Six reams short",
        recordedByEmployeeId: "employee-1", recordedAtUtc: details.delivery.dispatchedAtUtc,
        reviewedByEmployeeId: "employee-1", reviewedAtUtc: details.delivery.dispatchedAtUtc,
        resolvedByEmployeeId: null, resolvedAtUtc: null, resolutionRemarks: null, actionTaken: null,
        relatedReturnId: null, warehouseReturnNumber: null,
      }],
    };
    api.getReceivingDelivery.mockResolvedValue(withException);
    api.resolveReceivingException.mockResolvedValue(withException);

    renderPage();
    const dialog = within(await openDelivery());
    fireEvent.click(await dialog.findByRole("button", { name: "Discrepancy report" }));
    const printed = dialog.getByText("Six reams short").closest("[data-receiving-document]");
    expect(printed).toBeTruthy();
    expect(within(printed as HTMLElement).getByText("ISS-001")).toBeTruthy();
    fireEvent.click(dialog.getByRole("button", { name: "Back to receiving details" }));

    fireEvent.click(dialog.getByRole("button", { name: "Resolve" }));
    fireEvent.change(dialog.getByLabelText("Resolution remarks"), { target: { value: "Confirmed late shipment" } });
    fireEvent.change(dialog.getByLabelText("Action taken"), { target: { value: "Checked delivery register" } });
    fireEvent.click(dialog.getByRole("button", { name: "Resolve exception" }));

    expect(await dialog.findByText("Exception resolved.")).toBeTruthy();
    expect(api.resolveReceivingException).toHaveBeenCalledWith("delivery-1", "exception-1",
      expect.objectContaining({ remarks: "Confirmed late shipment", actionTaken: "Checked delivery register" }));
  });
});
