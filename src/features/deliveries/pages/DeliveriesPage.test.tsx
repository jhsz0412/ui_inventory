import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import DeliveriesPage from "@/features/deliveries/pages/DeliveriesPage";
import type { Delivery, DeliveryIssuanceAvailability } from "@/features/deliveries/types/delivery";
import { ApiError } from "@/services/api-error";

const api = vi.hoisted(() => ({
  getDeliveryOperationalAccess: vi.fn(),
  getDeliveries: vi.fn(),
  getDelivery: vi.fn(),
  getEligibleIssuances: vi.fn(),
  getIssuanceAvailability: vi.fn(),
  createDelivery: vi.fn(),
  saveDeliveryPreparation: vi.fn(),
  markDeliveryReadyForDispatch: vi.fn(),
  dispatchDelivery: vi.fn(),
}));
const permissions = vi.hoisted(() => new Set<string>());
vi.mock("@/features/deliveries/api/delivery-api", () => api);
vi.mock("@/features/auth/hooks/use-auth", () => ({
  useAuth: () => ({ user: { id: "employee-account" } }),
}));
vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({ hasPermission: (permission: string) => permissions.has(permission) }),
}));

const availability: DeliveryIssuanceAvailability = {
  reference: {
    issuanceId: "issuance-1",
    issuanceNumber: "ISS-001",
    requisitionId: "requisition-1",
    requisitionNumber: "RIS-011",
    departmentName: "Operations",
    fulfillmentId: "fulfillment-1",
  },
  status: "Issued",
  items: [{
    inventoryItemId: "item-1",
    storageLocationId: "location-1",
    itemName: "Paper",
    unitOfMeasure: "reams",
    storageLocationCode: "A01",
    warehouseName: "Central",
    quantityIssued: 5,
    quantityRemaining: 3,
    quantityPrepared: 2,
  }],
};

const preparing: Delivery = {
  id: "delivery-1",
  deliveryNumber: "DEL-001",
  ...availability.reference,
  isFulfillmentLinked: true,
  status: 1,
  preparedByEmployeeId: "employee-1",
  readyForDispatchByEmployeeId: null,
  dispatchedByEmployeeId: null,
  createdAtUtc: "2026-12-18T00:00:00Z",
  readyForDispatchAtUtc: null,
  dispatchedAtUtc: null,
  remarks: "One box",
  plannedDispatchDate: "2026-12-20",
  transportMethod: "Van",
  vehicleDetails: null,
  transportContact: null,
  dispatchRemarks: null,
  issuanceAvailability: availability,
  items: [{ id: "line-1", inventoryItemId: "item-1", storageLocationId: "location-1", quantityPrepared: 2 }],
};

function renderDispatch() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter><DeliveriesPage /></MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
  permissions.clear();
  permissions.add("deliveries.read");
  api.getDeliveryOperationalAccess.mockResolvedValue(undefined);
  api.getDeliveries.mockResolvedValue([preparing]);
  api.getDelivery.mockResolvedValue(preparing);
  api.getEligibleIssuances.mockResolvedValue([availability.reference]);
  api.getIssuanceAvailability.mockResolvedValue({
    ...availability,
    items: availability.items.map((item) => ({ ...item, quantityPrepared: 0 })),
  });
});

describe("Delivery Dispatch workspace", () => {
  it("blocks a requesting department before loading operational data", async () => {
    permissions.add("deliveries.create");
    api.getDeliveryOperationalAccess.mockRejectedValue(new ApiError("Forbidden", 403));

    renderDispatch();

    expect(await screen.findByText("You do not have permission to view this page")).toBeTruthy();
    expect(api.getDeliveries).not.toHaveBeenCalled();
    expect(api.getEligibleIssuances).not.toHaveBeenCalled();
    expect(screen.queryByRole("heading", { name: "Ready to deliver" })).toBeNull();
  });

  it("searches by requesting department and filters delivery status", async () => {
    renderDispatch();
    expect(await screen.findByRole("cell", { name: "DEL-001" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Ready to deliver" })).toBeNull();
    expect(api.getEligibleIssuances).not.toHaveBeenCalled();

    const search = screen.getByRole("searchbox", { name: "Search deliveries" });
    fireEvent.change(search, { target: { value: "operations" } });
    expect(screen.getByRole("cell", { name: "DEL-001" })).toBeTruthy();

    fireEvent.change(screen.getByRole("combobox", { name: "Filter by delivery status" }), { target: { value: "3" } });
    expect(screen.getByText("No deliveries match these filters.")).toBeTruthy();
  });

  it("opens the selected issuance directly and retries a partial delivery with the same request ID", async () => {
    permissions.add("deliveries.create");
    api.getEligibleIssuances.mockResolvedValue([
      { ...availability.reference, issuanceId: "issuance-older", issuanceNumber: "ISS-OLDER" },
      availability.reference,
    ]);
    api.createDelivery.mockRejectedValueOnce(new ApiError("Connection interrupted", 503)).mockResolvedValueOnce(preparing);
    renderDispatch();
    const queue = await screen.findByRole("table", { name: "Ready to deliver" });
    expect(within(queue).getByRole("rowheader", { name: "ISS-OLDER" })).toBeTruthy();
    fireEvent.click(within(queue).getByRole("button", { name: "Prepare delivery for ISS-001" }));
    const dialog = await screen.findByRole("dialog", { name: "Prepare delivery" });

    const input = await within(dialog).findByLabelText("Quantity for Paper at A01");
    expect(within(dialog).queryByLabelText("Issuance document")).toBeNull();
    expect(api.getIssuanceAvailability).toHaveBeenCalledExactlyOnceWith("issuance-1");
    fireEvent.change(input, { target: { value: "4" } });
    fireEvent.click(screen.getByRole("button", { name: "Create delivery" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(api.createDelivery).not.toHaveBeenCalled();

    fireEvent.change(input, { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("Transport method"), { target: { value: "Van" } });
    fireEvent.click(screen.getByRole("button", { name: "Create delivery" }));
    expect(await screen.findByText(/Connection interrupted/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Create delivery" }));
    expect(await screen.findByText("Delivery DEL-001 prepared.")).toBeTruthy();
    expect(api.createDelivery).toHaveBeenLastCalledWith(expect.objectContaining({
      requisitionId: "requisition-1",
      issuanceId: "issuance-1",
      requestId: api.createDelivery.mock.calls[0][0].requestId,
      transportMethod: "Van",
      items: [{ inventoryItemId: "item-1", storageLocationId: "location-1", quantityPrepared: 2 }],
    }));
    expect(api.createDelivery.mock.calls[1][0]).not.toHaveProperty("preparedByEmployeeId");
    const details = await screen.findByRole("dialog", { name: "Delivery details" });
    fireEvent.click(within(details).getByRole("button", { name: "Close dialog" }));
    expect(await screen.findByRole("button", { name: "Prepare delivery for ISS-001" })).toBeTruthy();
  });

  it("refreshes both tables after assigning the last available quantity", async () => {
    permissions.add("deliveries.create");
    api.getDeliveries.mockResolvedValue([]);
    api.createDelivery.mockImplementation(async () => {
      const saved = { ...preparing, items: preparing.items.map((item) => ({ ...item, quantityPrepared: 3 })) };
      api.getEligibleIssuances.mockResolvedValue([]);
      api.getDeliveries.mockResolvedValue([saved]);
      api.getDelivery.mockResolvedValue(saved);
      return saved;
    });
    renderDispatch();

    fireEvent.click(await screen.findByRole("button", { name: "Prepare delivery for ISS-001" }));
    fireEvent.change(await screen.findByLabelText("Quantity for Paper at A01"), { target: { value: "3" } });
    fireEvent.click(screen.getByRole("button", { name: "Create delivery" }));

    expect(await screen.findByText("No issued quantities are waiting to be added to a delivery.")).toBeTruthy();
    const details = await screen.findByRole("dialog", { name: "Delivery details" });
    fireEvent.click(within(details).getByRole("button", { name: "Close dialog" }));
    const deliveries = await screen.findByRole("table", { name: "Deliveries" });
    expect(screen.queryByRole("button", { name: "Prepare delivery for ISS-001" })).toBeNull();
    expect(within(deliveries).getByRole("cell", { name: "DEL-001" })).toBeTruthy();
  });

  it("saves edits to a Preparing delivery and shows the refreshed details", async () => {
    permissions.add("deliveries.update");
    api.saveDeliveryPreparation.mockImplementation(async (_id, request) => {
      const saved = { ...preparing, plannedDispatchDate: request.plannedDispatchDate, remarks: request.remarks };
      api.getDelivery.mockResolvedValue(saved);
      return saved;
    });

    renderDispatch();
    fireEvent.click(await screen.findByRole("button", { name: "Open DEL-001" }));
    fireEvent.click(await screen.findByRole("button", { name: "Edit preparation" }));
    fireEvent.change(screen.getByLabelText("Planned dispatch date"), { target: { value: "2026-12-21" } });
    fireEvent.change(screen.getByLabelText("Preparation remarks"), { target: { value: "Checked and sealed" } });
    fireEvent.click(screen.getByRole("button", { name: "Save preparation" }));

    expect(await screen.findByText("Delivery preparation saved.")).toBeTruthy();
    expect(screen.getByText("Checked and sealed")).toBeTruthy();
    expect(api.saveDeliveryPreparation).toHaveBeenCalledWith("delivery-1", expect.objectContaining({
      plannedDispatchDate: "2026-12-21",
      remarks: "Checked and sealed",
    }));
  });

  it("confirms readiness and dispatch, refreshes the delivery, and removes edit actions", async () => {
    permissions.add("deliveries.update");
    permissions.add("deliveries.dispatch");
    api.markDeliveryReadyForDispatch.mockImplementation(async () => {
      const ready = { ...preparing, status: 2 };
      api.getDelivery.mockResolvedValue(ready);
      return ready;
    });
    api.dispatchDelivery.mockImplementation(async () => {
      const dispatched = { ...preparing, status: 3, dispatchedAtUtc: "2026-12-20T01:00:00Z" };
      api.getDelivery.mockResolvedValue(dispatched);
      return dispatched;
    });

    renderDispatch();
    fireEvent.click(await screen.findByRole("button", { name: "Open DEL-001" }));
    fireEvent.click(await screen.findByRole("button", { name: "Mark ready for dispatch" }));
    fireEvent.click(await screen.findByRole("button", { name: "Confirm readiness" }));
    expect(await screen.findByText("Delivery marked ready for dispatch.")).toBeTruthy();

    fireEvent.click(await screen.findByRole("button", { name: "Dispatch delivery" }));
    expect(await screen.findByText(/Dispatch is irreversible/)).toBeTruthy();
    fireEvent.click(await screen.findByRole("button", { name: "Confirm dispatch" }));

    expect(await screen.findByText("Delivery dispatched.")).toBeTruthy();
    expect(api.dispatchDelivery).toHaveBeenCalledWith("delivery-1");
    await waitFor(() => expect(screen.queryByRole("button", { name: "Edit preparation" })).toBeNull());
    expect(screen.queryByRole("button", { name: "Dispatch delivery" })).toBeNull();
  });
});
