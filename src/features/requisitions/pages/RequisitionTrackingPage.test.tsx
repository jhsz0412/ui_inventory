import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import RequisitionTrackingPage from "@/features/requisitions/pages/RequisitionTrackingPage";
import RequisitionTrackingDetailsPage from "@/features/requisitions/pages/RequisitionTrackingDetailsPage";
import { ApiError } from "@/services/api-error";
import type { RequisitionTrackingDetail, RequisitionTrackingItem, RequisitionTrackingResponse, TrackingFilters } from "@/features/requisitions/types/requisition-tracking";

const state = vi.hoisted(() => ({
  list: { data: undefined as RequisitionTrackingResponse | undefined, isPending: false, isError: false, isFetching: false, error: null as unknown, refetch: vi.fn() },
  detail: { data: undefined as RequisitionTrackingDetail | undefined, isPending: false, isError: false, error: null as unknown, refetch: vi.fn() },
  filters: undefined as TrackingFilters | undefined, detailId: undefined as string | undefined,
}));
vi.mock("@/features/requisitions/hooks/use-requisition-tracking", () => ({
  useRequisitionTracking: (filters: TrackingFilters) => { state.filters = filters; return state.list; },
  useRequisitionTrackingDetail: (id: string | undefined) => { state.detailId = id; return state.detail; },
}));
vi.mock("@/features/requisitions/components/RequisitionDeliveryReceipts", () => ({
  default: ({ requisitionId }: { requisitionId: string }) => <p>Deliveries for {requisitionId}</p>,
}));

function row(): RequisitionTrackingItem {
  return {
    id: "req-1", requisitionNumber: "CS-26-12-001", creatorId: "colleague", creator: "Alice Requester",
    departmentId: "dept-1", department: "Laboratory", status: "Fulfilled", approvalStatus: "Approved", currentApprovalStep: null,
    submittedAtUtc: "2026-12-01T08:00:00Z", finalApprovedAtUtc: "2026-12-02T08:00:00Z", fulfillmentStatus: "PartiallyReceived",
    approvedQuantity: 10, issuedQuantity: 8, dispatchedQuantity: 6, receivedQuantity: 3, outstandingQuantity: 7,
    deliveryStatus: "Dispatched", receivingStatus: "PartiallyReceived", hasOpenException: true,
    lastActivityAtUtc: "2026-12-18T08:00:00Z", lifecycleStage: "Exception",
  };
}
function renderTracking(detail = false) {
  return render(<MemoryRouter initialEntries={[detail ? "/requisitions/tracking/req-1" : "/requisitions/tracking"]}>
    <Routes><Route path="/requisitions/tracking" element={<RequisitionTrackingPage />} />
      <Route path="/requisitions/tracking/:requisitionId" element={<RequisitionTrackingDetailsPage />} /></Routes>
  </MemoryRouter>);
}
function expectNoOperations() {
  expect(screen.queryByRole("button", { name: /issue|dispatch|receive|return|resolve|prepare|fulfill/i })).toBeNull();
  expect(screen.queryByRole("link", { name: /fulfillment|dispatch|receiving/i })).toBeNull();
}

beforeEach(() => {
  state.list.isPending = false; state.list.isError = false; state.list.isFetching = false; state.list.error = null; state.list.refetch.mockReset();
  state.detail.isPending = false; state.detail.isError = false; state.detail.error = null; state.detail.refetch.mockReset();
  state.list.data = { items: [row()], totalCount: 26, page: 1, pageSize: 25 };
  state.detail.data = { requisition: row(), timeline: [
    { id: "created", eventType: "Created", occurredAtUtc: "2026-12-01T08:00:00Z", source: "Requisitions", referenceNumber: "CS-26-12-001" },
    { id: "received", eventType: "Received", occurredAtUtc: "2026-12-18T08:00:00Z", source: "Receiving", referenceNumber: null },
  ] };
});

describe("read-only requisition tracking", () => {
  it("shows real summary values and opens the tracking timeline without operational actions", () => {
    renderTracking();
    expect(screen.getByRole("heading", { name: "Requisition Tracking" })).toBeTruthy();
    expect(screen.getByText("Alice Requester")).toBeTruthy();
    expect(screen.getByText("Laboratory")).toBeTruthy();
    expect(screen.getByText("Open exception")).toBeTruthy();
    expect(screen.getByText("Outstanding")).toBeTruthy();
    expect(screen.getByText("7")).toBeTruthy();
    expectNoOperations();
    fireEvent.click(screen.getByRole("link", { name: "Open tracking CS-26-12-001" }));
    expect(screen.getByRole("heading", { name: "Timeline" })).toBeTruthy();
    expect(state.detailId).toBe("req-1");
    expectNoOperations();
  });

  it("sends search, status, progress and date sorting to the backend and resets the page", () => {
    renderTracking();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(state.filters?.page).toBe(2);
    fireEvent.change(screen.getByLabelText("Search requisition number"), { target: { value: " CS-26 " } });
    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "Fulfilled" } });
    fireEvent.change(screen.getByLabelText("Progress"), { target: { value: "Exception" } });
    fireEvent.change(screen.getByLabelText("Date sorting"), { target: { value: "submittedAt:asc" } });
    fireEvent.click(screen.getByRole("button", { name: "Apply filters" }));
    expect(state.filters).toEqual({ search: "CS-26", status: "Fulfilled", progress: "Exception", sortBy: "submittedAt", descending: false, page: 1, pageSize: 25 });
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(state.filters).toMatchObject({ search: "", status: "", progress: "", page: 1, sortBy: "latestActivity" });
    expect((screen.getByLabelText("Search requisition number") as HTMLInputElement).value).toBe("");
  });

  it("uses total count for pagination and refreshes on request", () => {
    renderTracking();
    expect((screen.getByRole("button", { name: "Previous" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Page 2 of 2 · 26 results")).toBeTruthy();
    expect((screen.getByRole("button", { name: "Next" }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(state.list.refetch).toHaveBeenCalledOnce();
  });

  it("shows loading without fabricated rows", () => {
    state.list.isPending = true; state.list.data = undefined;
    renderTracking();
    expect(screen.getByRole("status").textContent).toContain("Loading");
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("shows an empty scope/filter result", () => {
    state.list.data = { items: [], totalCount: 0, page: 1, pageSize: 25 };
    renderTracking();
    expect(screen.getByText("No matching requisitions in your access scope.")).toBeTruthy();
  });

  it("shows errors and supports retry", () => {
    state.list.isError = true; state.list.error = new ApiError("Tracking request failed", 503);
    renderTracking();
    expect(screen.getByRole("alert").textContent).toContain("Tracking request failed");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(state.list.refetch).toHaveBeenCalledOnce();
  });

  it("shows the chronological timeline and lifecycle details without write controls", () => {
    renderTracking(true);
    const milestones = within(screen.getByRole("list")).getAllByRole("listitem");
    expect(milestones[0].textContent).toContain("Created");
    expect(milestones[1].textContent).toContain("Received");
    expect(screen.getByText("Exception")).toBeTruthy();
    expect(screen.getByText("Approval: Approved")).toBeTruthy();
    expect(screen.getByText("Deliveries for req-1")).toBeTruthy();
    expectNoOperations();
  });

  it("shows safe loading and unavailable detail states", () => {
    state.detail.isPending = true; state.detail.data = undefined;
    const { unmount } = renderTracking(true);
    expect(screen.getByRole("status").textContent).toContain("Loading tracking details");
    unmount();
    state.detail.isPending = false; state.detail.isError = true; state.detail.error = new ApiError("Tracking unavailable", 404);
    renderTracking(true);
    expect(screen.getByRole("alert").textContent).toContain("Tracking unavailable");
    expect(screen.queryByRole("list")).toBeNull();
    expectNoOperations();
  });
});
