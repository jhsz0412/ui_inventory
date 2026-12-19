import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import RequisitionDeliveryReceipts from "./RequisitionDeliveryReceipts";
import type { RequisitionDeliveryReceipt } from "@/features/requisitions/api/requisition-receiving-api";
import { ApiError } from "@/services/api-error";

const api = vi.hoisted(() => ({
  getRequisitionDeliveries: vi.fn(),
  confirmRequisitionReceipt: vi.fn(),
}));
vi.mock("@/features/requisitions/api/requisition-receiving-api", () => api);
vi.mock("@/features/auth/hooks/use-auth", () => ({ useAuth: () => ({ user: { id: "requester" } }) }));

const delivery: RequisitionDeliveryReceipt = {
  id: "delivery-1", deliveryNumber: "DEL-01", status: "PartiallyReceived", canConfirm: true,
  items: [{
    id: "line-1", itemName: "Paper", unitOfMeasure: "reams",
    expectedQuantity: 10, receivedQuantity: 4, remainingQuantity: 6,
  }],
};

function renderReceipts() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <RequisitionDeliveryReceipts requisitionId="requisition-1" />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  vi.resetAllMocks();
});

it("records the entered quantity and refreshes the delivery when the remaining items are confirmed", async () => {
  api.getRequisitionDeliveries.mockResolvedValueOnce([delivery]).mockResolvedValueOnce([{
    ...delivery, status: "Received", canConfirm: false,
    items: [{ ...delivery.items[0], receivedQuantity: 10, remainingQuantity: 0 }],
  }]);
  api.confirmRequisitionReceipt.mockResolvedValue(undefined);
  renderReceipts();

  fireEvent.change(await screen.findByLabelText("Quantity received for Paper"), { target: { value: "6" } });
  fireEvent.click(screen.getByRole("button", { name: "Confirm receipt" }));

  expect(await screen.findByText("Receipt recorded.")).toBeTruthy();
  expect(api.confirmRequisitionReceipt).toHaveBeenCalledWith("requisition-1", "delivery-1", {
    requestId: expect.any(String), items: [{ deliveryItemId: "line-1", quantityReceived: 6 }],
  });
  expect(screen.getByText("10 of 10 reams received")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Confirm receipt" })).toBeNull();
});

it("shows a read-only delivery when the API marks it unavailable for confirmation", async () => {
  api.getRequisitionDeliveries.mockResolvedValue([{ ...delivery, canConfirm: false }]);
  renderReceipts();

  expect(await screen.findByText("DEL-01")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Confirm receipt" })).toBeNull();
});

it("keeps the same request ID when retrying a receipt after a network error", async () => {
  api.getRequisitionDeliveries.mockResolvedValue([delivery]);
  api.confirmRequisitionReceipt.mockRejectedValueOnce(new ApiError("Connection lost", 503)).mockResolvedValueOnce(undefined);
  renderReceipts();

  fireEvent.change(await screen.findByLabelText("Quantity received for Paper"), { target: { value: "2" } });
  fireEvent.click(screen.getByRole("button", { name: "Confirm receipt" }));
  expect((await screen.findByRole("alert")).textContent).toContain("Connection lost");
  fireEvent.click(screen.getByRole("button", { name: "Confirm receipt" }));
  expect(await screen.findByText("Receipt recorded.")).toBeTruthy();
  expect(api.confirmRequisitionReceipt.mock.calls[0]).toEqual(api.confirmRequisitionReceipt.mock.calls[1]);
});
