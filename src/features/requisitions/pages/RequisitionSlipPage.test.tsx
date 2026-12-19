import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { getRequisitionSlip } from "@/features/requisitions/api/requisition-api";
import RequisitionSlipPage from "./RequisitionSlipPage";

vi.mock("@/features/requisitions/api/requisition-api", () => ({ getRequisitionSlip: vi.fn() }));
afterEach(() => vi.restoreAllMocks());

it("prints the selected slip and keeps empty signatories blank", async () => {
  vi.mocked(getRequisitionSlip).mockResolvedValue({
    requisitionNumber: "RIS-22", office: "City Engineering", purpose: "Office supplies",
    items: [{ stockNumber: "102481", unit: "pc", description: "Correction tape", requested: 9,
      available: false, issued: 2, balance: 7, remarks: "For filing" }],
    requestedBy: { name: "Ana Cruz", designation: "Engineer", date: "2026-12-18T23:00:00Z", signature: null },
    approvedBy: null, issuedBy: null, receivedBy: [],
  });
  const print = vi.spyOn(window, "print").mockImplementation(() => {});
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={["/requisitions/r22/slip"]}>
    <Routes><Route path="/requisitions/:requisitionId/slip" element={<RequisitionSlipPage />} /></Routes>
  </MemoryRouter></QueryClientProvider>);
  await screen.findByText("RIS-22");
  expect(getRequisitionSlip).toHaveBeenCalledWith("r22");
  const row = screen.getByText("Correction tape").closest("tr")!;
  expect(within(row).getAllByRole("cell").map(cell => cell.textContent)).toEqual(
    ["102481", "pc", "Correction tape", "9", "", "✓", "2", "7", "For filing"]);
  const names = screen.getByText("Printed Name").closest("tr")!;
  expect(within(names).getAllByRole("cell").map(cell => cell.textContent)).toEqual(["Ana Cruz", "", "", ""]);
  fireEvent.click(screen.getByRole("button", { name: "Print slip" }));
  await waitFor(() => expect(print).toHaveBeenCalledOnce());
});

it.each(["Jane Aquino", "A different receiver"])(
  "prints one receiver with the latest receipt even when the earlier receiver was %s",
  async (earlierReceiver) => {
    vi.mocked(getRequisitionSlip).mockResolvedValue({
      requisitionNumber: "CS-26-12-001", office: "Quezon City University", purpose: "Office supplies",
      items: [], requestedBy: null, approvedBy: null, issuedBy: null,
      receivedBy: [
        { name: earlierReceiver, designation: "Earlier designation", date: "2026-12-18T08:00:00Z", signature: "/earlier.png" },
        { name: "Jane Aquino", designation: "Receiving Officer", date: "2026-12-19T14:45:00Z", signature: "/latest.png" },
      ],
    });
    render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={["/requisitions/r22/slip"]}>
      <Routes><Route path="/requisitions/:requisitionId/slip" element={<RequisitionSlipPage />} /></Routes>
    </MemoryRouter></QueryClientProvider>);

    await screen.findByRole("columnheader", { name: "Received by:" });
    const receiverCell = (field: string) =>
      within(screen.getByRole("rowheader", { name: field }).closest("tr")!).getAllByRole("cell")[3];
    const signature = within(receiverCell("Signature")).getAllByRole("img");
    expect(signature).toHaveLength(1);
    expect(signature[0].getAttribute("src")).toBe("/latest.png");
    expect(receiverCell("Printed Name").textContent).toBe("Jane Aquino");
    expect(receiverCell("Designation").textContent).toBe("Receiving Officer");
    expect(receiverCell("Date").textContent).toMatch(/^Dec 19, 2026$/);
  },
);
