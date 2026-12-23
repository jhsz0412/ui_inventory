import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import RequisitionsPage from "@/features/requisitions/pages/RequisitionsPage";
import type { RequisitionListFilters, RequisitionListResponse } from "@/features/requisitions/types/requisition-list";

const state = vi.hoisted(() => ({
  data: undefined as RequisitionListResponse | undefined,
  isPending: false, isError: false, isFetching: false, error: null as unknown,
  refetch: vi.fn(), filters: undefined as RequisitionListFilters | undefined,
  permissions: new Set<string>(),
}));
vi.mock("@/features/requisitions/hooks/use-requisition-list", () => ({
  useRequisitionList: (filters: RequisitionListFilters) => { state.filters = filters; return state; },
}));
vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({ hasPermission: (permission: string) => state.permissions.has(permission) }),
}));
vi.mock("@/features/requisitions/components/CreateRequisitionForm", () => ({
  default: ({ onSuccess }: { onSuccess: (row: { id: string }) => void }) =>
    <button onClick={() => onSuccess({ id: "created" })}>Save draft</button>,
}));

function renderPage() {
  return render(<MemoryRouter initialEntries={["/requisitions"]}><Routes>
    <Route path="/requisitions" element={<RequisitionsPage />} />
    <Route path="/requisitions/:id" element={<h1>Existing details page</h1>} />
  </Routes></MemoryRouter>);
}

beforeEach(() => {
  state.isPending = false; state.isError = false; state.isFetching = false;
  state.error = null; state.refetch.mockReset(); state.permissions = new Set(["requisitions.read"]);
  state.data = {
    items: [{
      id: "req-1", requisitionNumber: "CS-26-12-001", purpose: "Laboratory supplies", status: "Draft",
      departmentId: "dept-1", departmentName: "Laboratory", requestedByEmployeeId: "colleague",
      creatorName: "Alice Requester", recipientName: "Bob Receiver", fiscalYearId: "fy-1", fiscalYearCode: "FY-2026",
      requestedAtUtc: "2026-12-18T08:00:00Z", approvalStatus: "NotStarted", itemCount: 2,
      fulfillmentStatus: null, requestedQuantity: 10, issuedQuantity: 4, receivedQuantity: 2,
    }],
    totalCount: 26, page: 1, pageSize: 25,
    creators: [{ id: "colleague", label: "Alice Requester" }],
    fiscalYears: [{ id: "fy-1", label: "FY-2026" }],
  };
});

describe("Department Requisitions", () => {
  it("shows department colleagues, recipient, approval and aggregate progress", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Department Requisitions" })).toBeTruthy();
    expect(screen.getAllByText("Alice Requester").length).toBeGreaterThan(0);
    expect(screen.getByText("Recipient: Bob Receiver")).toBeTruthy();
    expect(screen.getByText("Laboratory")).toBeTruthy();
    expect(screen.getByText("Issued 4 / 10 · Received 2")).toBeTruthy();
    expect(screen.getByText(/Approval: Not started/i)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /issue|dispatch|receive|prepare|resolve/i })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "View CS-26-12-001" }));
    expect(screen.getByRole("heading", { name: "Existing details page" })).toBeTruthy();
  });

  it("applies all search and filter values to the backend query and resets pagination", () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(state.filters?.page).toBe(2);
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "  laboratory  " } });
    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "Draft" } });
    fireEvent.change(screen.getByLabelText("Approval"), { target: { value: "NotStarted" } });
    fireEvent.click(screen.getByText("Advanced filters"));
    fireEvent.change(screen.getByLabelText("Fiscal year"), { target: { value: "fy-1" } });
    fireEvent.change(screen.getByLabelText("Creator"), { target: { value: "colleague" } });
    fireEvent.change(screen.getByLabelText("From date (UTC)"), { target: { value: "2026-12-01" } });
    fireEvent.change(screen.getByLabelText("To date (UTC)"), { target: { value: "2026-12-18" } });
    fireEvent.change(screen.getByLabelText("Sort"), { target: { value: "number:asc" } });
    fireEvent.change(screen.getByLabelText("Page size"), { target: { value: "10" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply filters" }));
    expect(state.filters).toEqual({
      search: "laboratory", status: "Draft", approvalStatus: "NotStarted", fiscalYearId: "fy-1", creatorId: "colleague",
      fromDate: "2026-12-01", toDate: "2026-12-18", sortBy: "number", descending: false, page: 1, pageSize: 10,
    });
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(state.filters).toMatchObject({ search: "", status: "", creatorId: "", page: 1, pageSize: 25 });
    expect((screen.getByLabelText("Search") as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText("Creator") as HTMLSelectElement).value).toBe("");
  });

  it("paginates with the total count and disables unavailable controls", () => {
    renderPage();
    expect((screen.getByRole("button", { name: "Previous" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(state.filters?.page).toBe(2);
    expect(screen.getByText("Page 2 of 2 · 26 results")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Next" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Previous" }));
    expect(state.filters?.page).toBe(1);
  });

  it("shows loading without fake rows", () => {
    state.isPending = true; state.data = undefined;
    renderPage();
    expect(screen.getByRole("status")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("shows an error with retry", () => {
    state.isError = true; state.error = new Error("Network unavailable"); state.data = undefined;
    renderPage();
    expect(screen.getByRole("alert").textContent).toContain("Unable to load requisitions");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(state.refetch).toHaveBeenCalledOnce();
  });

  it("shows an empty filtered state", () => {
    state.data = { ...state.data!, items: [], totalCount: 0 };
    renderPage();
    expect(screen.getByText(/No matching requisitions/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Create requisition" })).toBeNull();
  });

  it("preserves authorized draft creation and opens existing details after success", () => {
    state.permissions.add("requisitions.create");
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Create requisition" }));
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    expect(screen.getByRole("heading", { name: "Existing details page" })).toBeTruthy();
  });
});
