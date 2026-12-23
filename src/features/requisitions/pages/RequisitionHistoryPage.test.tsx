import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import RequisitionHistoryPage from "@/features/requisitions/pages/RequisitionHistoryPage";
import { ApiError } from "@/services/api-error";
import type { HistoryFilters, RequisitionHistoryResponse, RequisitionHistorySummary } from "@/features/requisitions/types/requisition-history";

const state = vi.hoisted(() => ({
  data: undefined as { history: RequisitionHistoryResponse; requisition: RequisitionHistorySummary | null } | undefined,
  isPending: false, isError: false, isFetching: false, error: null as unknown, refetch: vi.fn(),
  filters: undefined as HistoryFilters | undefined, id: undefined as string | undefined,
}));
vi.mock("@/features/requisitions/hooks/use-requisition-history", () => ({
  useRequisitionHistory: (filters: HistoryFilters, id?: string) => { state.filters = filters; state.id = id; return state; },
}));
const summary: RequisitionHistorySummary = {
  id: "req-1", requisitionNumber: "CS-26-12-001", creatorId: "creator", creator: "Alice Requester",
  departmentId: "department", department: "Laboratory", fiscalYearId: "fy-1", fiscalYear: "FY-2026", status: "Approved", purpose: "Lab supplies",
};
function renderHistory(path = "/requisitions/history") {
  return render(<MemoryRouter initialEntries={[path]}><Routes>
    <Route path="/requisitions/history" element={<RequisitionHistoryPage />} />
    <Route path="/requisitions/history/:requisitionId" element={<RequisitionHistoryPage />} />
  </Routes></MemoryRouter>);
}
function noOperations() {
  expect(screen.queryByRole("button", { name: /edit|cancel|approve|issue|dispatch|receive|resolve/i })).toBeNull();
}
beforeEach(() => {
  state.isPending = false; state.isError = false; state.isFetching = false; state.error = null; state.refetch.mockReset();
  state.data = {
    requisition: null,
    history: { totalCount: 26, page: 1, pageSize: 25, requisitions: [summary],
      creators: [{ id: "creator", label: "Alice Requester" }], fiscalYears: [{ id: "fy-1", label: "FY-2026" }],
      actions: ["ExceptionResolved", "Created"],
      items: [{ id: "resolved:1", requisitionId: "req-1", requisitionNumber: "CS-26-12-001", action: "ExceptionResolved", source: "Receiving",
        occurredAtUtc: "2026-12-18T08:00:00Z", actorEmployeeId: "actor-1", actor: "Bob Reviewer",
        previousStatus: "UnderReview", newStatus: "Resolved", remarks: "Verified the replacement items.",
        deliveryId: "delivery-1", deliveryNumber: "DEL-0001", issuanceId: "issuance-1", issuanceNumber: "ISS-0001",
        exceptionId: "exception-1", exceptionType: "MissingQuantity", exceptionStatus: "Resolved", relatedReference: "RTR-0001" },
      { id: "created:1", requisitionId: "req-1", requisitionNumber: "CS-26-12-001", action: "Created", source: "Requisitions",
        occurredAtUtc: "2026-12-01T08:00:00Z", actorEmployeeId: "creator", actor: "Alice Requester", previousStatus: null, newStatus: null,
        remarks: null, deliveryId: null, deliveryNumber: null, issuanceId: null, issuanceNumber: null, exceptionId: null, exceptionType: null, exceptionStatus: null, relatedReference: null }],
    },
  };
});

describe("Requisition History & Audit", () => {
  it("shows newest-first events with actors, changes, remarks and correct references", () => {
    renderHistory();
    expect(screen.getByRole("heading", { name: "Requisition History & Audit" })).toBeTruthy();
    const entries = within(screen.getByRole("list", { name: "Audit event timeline" })).getAllByRole("listitem");
    expect(entries[0].textContent).toContain("Exception Resolved");
    expect(entries[1].textContent).toContain("Created");
    expect(screen.getByText("Acting employee: Bob Reviewer")).toBeTruthy();
    expect(screen.getByText("Status: Under Review → Resolved")).toBeTruthy();
    expect(screen.getByText("Verified the replacement items.")).toBeTruthy();
    expect(screen.getByText("DEL-0001")).toBeTruthy(); expect(screen.getByText("ISS-0001")).toBeTruthy();
    expect(screen.getByText(/exception-1 · Missing Quantity · Resolved/)).toBeTruthy();
    expect(screen.getByText("RTR-0001")).toBeTruthy();
    noOperations();
  });

  it("applies all filters to the backend and resets pagination", () => {
    renderHistory();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(state.filters?.page).toBe(2);
    fireEvent.change(screen.getByLabelText("Search requisition number"), { target: { value: " CS-26 " } });
    fireEvent.click(screen.getByText("Advanced filters"));
    fireEvent.change(screen.getByLabelText("Creator"), { target: { value: "creator" } });
    fireEvent.change(screen.getByLabelText("Current requisition status"), { target: { value: "Approved" } });
    fireEvent.change(screen.getByLabelText("Action"), { target: { value: "ExceptionResolved" } });
    fireEvent.change(screen.getByLabelText("Fiscal year"), { target: { value: "fy-1" } });
    fireEvent.change(screen.getByLabelText("From date (UTC)"), { target: { value: "2026-12-01" } });
    fireEvent.change(screen.getByLabelText("To date (UTC)"), { target: { value: "2026-12-18" } });
    fireEvent.change(screen.getByLabelText("Page size"), { target: { value: "10" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply filters" }));
    expect(state.filters).toEqual({ search: "CS-26", creatorId: "creator", status: "Approved", action: "ExceptionResolved", fiscalYearId: "fy-1",
      fromDate: "2026-12-01", toDate: "2026-12-18", page: 1, pageSize: 10 });
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(state.filters).toMatchObject({ search: "", creatorId: "", status: "", action: "", page: 1, pageSize: 25 });
    expect((screen.getByLabelText("Search requisition number") as HTMLInputElement).value).toBe("");
  });

  it("paginates event counts and refreshes", () => {
    renderHistory();
    expect((screen.getByRole("button", { name: "Previous" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Page 2 of 2 · 26 events")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Next" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(state.refetch).toHaveBeenCalledOnce();
  });

  it("loads an authorized requisition history and displays its read-only summary", () => {
    state.data!.requisition = summary;
    renderHistory("/requisitions/history/req-1");
    expect(state.id).toBe("req-1");
    const region = screen.getByRole("region", { name: "Requisition summary" });
    expect(within(region).getByText("Lab supplies")).toBeTruthy();
    expect(within(region).getByText(/Alice Requester.*Laboratory.*FY-2026/)).toBeTruthy();
    noOperations();
  });

  it("renders remarks as text, including markup supplied in historical records", () => {
    state.data!.history.items[0].remarks = "<script>unexpected()</script>";
    const { container } = renderHistory();
    expect(screen.getByText("<script>unexpected()</script>")).toBeTruthy();
    expect(container.querySelector("script")).toBeNull();
  });

  it("shows loading and empty states without fake history", () => {
    state.isPending = true; state.data = undefined;
    const { unmount } = renderHistory();
    expect(screen.getByRole("status").textContent).toContain("Loading");
    expect(screen.queryByRole("list", { name: "Audit event timeline" })).toBeNull();
    unmount(); state.isPending = false;
    renderHistory();
    expect(screen.getByText("No matching history in your access scope.")).toBeTruthy();
  });

  it("shows failures without leaking prior rows and retries", () => {
    state.isError = true; state.error = new ApiError("History unavailable", 404);
    renderHistory();
    expect(screen.getByRole("alert").textContent).toContain("History unavailable");
    expect(screen.queryByText("Verified the replacement items.")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(state.refetch).toHaveBeenCalledOnce();
    noOperations();
  });
});
