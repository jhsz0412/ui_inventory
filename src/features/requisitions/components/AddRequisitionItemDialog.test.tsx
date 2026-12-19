import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import type { PpmpItemUtilization } from "@/features/planning/types/ppmp";
import type { AddRequisitionItemsRequest } from "@/features/requisitions/api/requisition-api";
import type { Requisition, RequisitionItem } from "@/features/requisitions/types/requisition";
import { ApiError } from "@/services/api-error";
import AddRequisitionItemDialog from "./AddRequisitionItemDialog";

const mock = vi.hoisted(() => ({
  addRequisitionItems: vi.fn(),
  getRequisition: vi.fn(),
  usePpmpUtilization: vi.fn(),
}));
vi.mock("@/features/requisitions/api/requisition-api", () => ({
  addRequisitionItems: mock.addRequisitionItems,
  getRequisition: mock.getRequisition,
}));
vi.mock("@/features/planning/hooks/use-ppmps", () => ({
  ppmpsQueryKey: ["ppmps"],
  usePpmps: () => ({ data: [{ id: "ppmp-1", code: "PPMP-2026" }] }),
  usePpmpUtilization: mock.usePpmpUtilization,
}));

function ppmpItem(id: string, name: string, changes: Partial<PpmpItemUtilization> = {}): PpmpItemUtilization {
  return {
    ppmpItemId: id, inventoryItemId: `inventory-${id}`, itemCode: `CODE-${id}`, itemName: name,
    unitOfMeasureCode: "pc", approvedQuantity: 10, reservedQuantity: 0, fulfilledQuantity: 0,
    remainingQuantity: 10, estimatedUnitCost: 0, approvedBudget: 0, reservedBudget: 0,
    fulfilledBudget: 0, remainingBudget: 0, ...changes,
  };
}

type ItemRequest = AddRequisitionItemsRequest["items"][number];

function requisitionLine(request: ItemRequest): RequisitionItem {
  return {
    id: `line-${request.ppmpItemId}`, fulfilledQuantity: 0, estimatedUnitCost: 0,
    stockNumber: null, itemName: null, unitOfMeasure: null, unitOfMeasureCode: null,
    remainingQuantity: request.quantityRequested, ...request,
  };
}

const requisition: Requisition = {
  id: "req-1", requisitionNumber: "RIS-1", requestedByEmployeeId: "employee-1", departmentId: "dept-1",
  fiscalYearId: "fy-1", requestedAtUtc: "2026-12-20T08:00:00Z", purpose: "Office supplies", status: "Draft",
  items: [requisitionLine({ ppmpItemId: "already", inventoryItemId: "inventory-already", quantityRequested: 1, notes: null })],
  receivedByEmployeeId: null, requestedBy: null, receivedBy: null, department: null, fiscalYear: null,
  responsibilityCenterCode: null, approval: null, issuedBy: null,
};

function renderDialog() {
  const client = new QueryClient();
  const onSuccess = vi.fn();
  function DialogWithRequisition() {
    const { data } = useQuery({
      queryKey: ["requisitions", requisition.id],
      queryFn: () => mock.getRequisition(requisition.id) as Promise<Requisition>,
      initialData: requisition,
      enabled: false,
    });
    return <AddRequisitionItemDialog requisition={data} onSuccess={onSuccess} onClose={() => {}} />;
  }
  render(<QueryClientProvider client={client}><DialogWithRequisition /></QueryClientProvider>);
  return onSuccess;
}

beforeEach(() => {
  vi.resetAllMocks();
  mock.usePpmpUtilization.mockReturnValue({ data: { items: [
    ppmpItem("paper", "Paper"),
    ppmpItem("pens", "Pens", { estimatedUnitCost: 5, remainingBudget: 20 }),
    ppmpItem("already", "Already requested"),
    ppmpItem("depleted", "Depleted", { remainingQuantity: 0 }),
  ] } });
  mock.getRequisition.mockResolvedValue(requisition);
});

it("keeps selections while searching and saves multiple items in one request", async () => {
  mock.addRequisitionItems.mockImplementation(async (_id, request: AddRequisitionItemsRequest) => ({
    ...requisition,
    items: [...requisition.items, ...request.items.map(requisitionLine)],
  }));
  const onSuccess = renderDialog();
  expect(screen.queryByRole("checkbox", { name: "Select Already requested" })).toBeNull();
  expect(screen.queryByRole("checkbox", { name: "Select Depleted" })).toBeNull();
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Paper" }));
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "CODE-pens" } });
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Pens" }));
  fireEvent.change(screen.getByLabelText("Quantity for Paper"), { target: { value: "2.5" } });
  fireEvent.change(screen.getByLabelText("Notes for Pens"), { target: { value: "Blue ink" } });
  fireEvent.click(screen.getByRole("button", { name: "Add 2 items" }));

  await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(2));
  expect(mock.addRequisitionItems.mock.calls).toEqual([
    ["req-1", { items: [
      { ppmpItemId: "paper", inventoryItemId: "inventory-paper", quantityRequested: 2.5, notes: null },
      { ppmpItemId: "pens", inventoryItemId: "inventory-pens", quantityRequested: 1, notes: "Blue ink" },
    ] }],
  ]);
});

it("select all checks only the items shown by the current search", () => {
  renderDialog();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "CODE-pens" } });
  fireEvent.click(screen.getByRole("checkbox", { name: "Select all shown items" }));

  expect(screen.getByLabelText("Quantity for Pens")).toBeTruthy();
  expect(screen.queryByLabelText("Quantity for Paper")).toBeNull();

  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "" } });
  expect((screen.getByRole("checkbox", { name: "Select Paper" }) as HTMLInputElement).checked).toBe(false);
  expect((screen.getByRole("checkbox", { name: "Select Pens" }) as HTMLInputElement).checked).toBe(true);
  expect(screen.getByRole("button", { name: "Add 1 item" })).toBeTruthy();
});

it("validates all selected lines before saving", () => {
  renderDialog();
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Paper" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Pens" }));
  fireEvent.change(screen.getByLabelText("Quantity for Paper"), { target: { value: "11" } });
  fireEvent.change(screen.getByLabelText("Quantity for Pens"), { target: { value: "5" } });
  fireEvent.click(screen.getByRole("button", { name: "Add 2 items" }));

  expect(screen.getByText(/only 10 remains in the PPMP/i)).toBeTruthy();
  expect(screen.getByText(/remains in the PPMP budget/i)).toBeTruthy();
  expect(mock.addRequisitionItems).not.toHaveBeenCalled();
});

it("keeps every selection when the atomic save fails and retries the whole batch", async () => {
  let saved = requisition;
  mock.getRequisition.mockImplementation(async () => saved);
  mock.addRequisitionItems.mockImplementationOnce(async () => {
    throw new ApiError("PPMP allocation changed. Try a lower quantity.", 400);
  });
  const onSuccess = renderDialog();
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Paper" }));
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Pens" }));
  fireEvent.change(screen.getByLabelText("Quantity for Pens"), { target: { value: "2" } });
  fireEvent.change(screen.getByLabelText("Notes for Pens"), { target: { value: "Blue ink" } });
  fireEvent.click(screen.getByRole("button", { name: "Add 2 items" }));

  expect(await screen.findByText(/PPMP allocation changed/)).toBeTruthy();
  expect((screen.getByRole("checkbox", { name: "Select Paper" }) as HTMLInputElement).checked).toBe(true);
  expect((screen.getByRole("checkbox", { name: "Select Pens" }) as HTMLInputElement).checked).toBe(true);
  expect((screen.getByLabelText("Notes for Pens") as HTMLInputElement).value).toBe("Blue ink");

  mock.addRequisitionItems.mockImplementationOnce(async (_id, request: AddRequisitionItemsRequest) => {
    saved = { ...saved, items: [...saved.items, ...request.items.map(requisitionLine)] };
    return saved;
  });
  fireEvent.click(screen.getByRole("button", { name: "Add 2 items" }));

  await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(2));
  expect(mock.addRequisitionItems).toHaveBeenCalledTimes(2);
  expect(mock.addRequisitionItems.mock.calls[1][1].items.map((item: ItemRequest) => item.ppmpItemId)).toEqual(["paper", "pens"]);
});

it("recognizes a saved batch when the request response was lost", async () => {
  mock.addRequisitionItems.mockRejectedValue(new Error("Connection interrupted"));
  mock.getRequisition.mockResolvedValue({
    ...requisition,
    items: [
      ...requisition.items,
      requisitionLine({ ppmpItemId: "paper", inventoryItemId: "inventory-paper", quantityRequested: 1, notes: null }),
    ],
  });
  const onSuccess = renderDialog();
  fireEvent.click(screen.getByRole("checkbox", { name: "Select Paper" }));
  fireEvent.click(screen.getByRole("button", { name: "Add 1 item" }));

  await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(1));
  expect(mock.addRequisitionItems).toHaveBeenCalledTimes(1);
});
