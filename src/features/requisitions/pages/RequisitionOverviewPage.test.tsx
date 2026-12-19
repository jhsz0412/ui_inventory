import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import RequisitionOverviewPage from "@/features/requisitions/pages/RequisitionOverviewPage";
import type { RequisitionOverview } from "@/features/requisitions/api/requisition-overview-api";

const state = vi.hoisted(() => ({
  data: undefined as RequisitionOverview | undefined,
  isPending: false, isError: false, isFetching: false, refetch: vi.fn(),
}));
vi.mock("@/features/requisitions/hooks/use-requisition-overview", () => ({ useRequisitionOverview: () => state }));
vi.mock("@/features/auth/hooks/use-permissions", () => ({ usePermissions: () => ({ hasPermission: () => true }) }));

function renderPage() { return render(<MemoryRouter><RequisitionOverviewPage /></MemoryRouter>); }

beforeEach(() => {
  state.isPending = false; state.isError = false; state.isFetching = false;
  state.refetch.mockReset();
  state.data = { accessScope: "Department", total: 0, counts: {}, recentRequisitions: [] };
});

describe("Requisition Overview", () => {
  it("shows loading without fabricated statistics", () => {
    state.isPending = true; state.data = undefined;
    renderPage();
    expect(screen.getByRole("status").textContent).toContain("Loading");
    expect(screen.queryByText("Total requisitions")).toBeNull();
  });
  it("shows errors and retries", () => {
    state.isError = true; state.data = undefined;
    renderPage();
    expect(screen.getByRole("alert").textContent).toContain("Unable to load");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(state.refetch).toHaveBeenCalledOnce();
  });
  it("shows an empty state without cross-page navigation links", () => {
    renderPage();
    expect(screen.getByText("No requisitions are available in your access scope.")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "History & Audit" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Requisition Tracking" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Department Requisitions" })).toBeNull();
  });
  it("renders server statistics, status and department detail links", () => {
    state.data = {
      accessScope: "Department", total: 23, counts: { Draft: 17, Completed: 6 },
      recentRequisitions: [{ id: "req-1", requisitionNumber: "REQ-001", departmentId: "dept-1", requestedAtUtc: "2026-12-18T08:00:00Z", status: "Draft", fulfillmentId: null }],
    };
    renderPage();
    expect(screen.getByText("23")).toBeTruthy();
    expect(screen.getByText("17")).toBeTruthy();
    expect(screen.getByText("6")).toBeTruthy();
    expect(screen.getByRole("link", { name: "View REQ-001" }).getAttribute("href")).toBe("/requisitions/req-1");
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));
    expect(state.refetch).toHaveBeenCalledOnce();
  });
  it("links processing records to the authorized fulfillment page", () => {
    state.data = { accessScope: "ProcessingDepartment", total: 1, counts: {}, recentRequisitions: [
      { id: "req-1", requisitionNumber: "REQ-001", departmentId: "other", requestedAtUtc: "2026-12-18T08:00:00Z", status: "Approved", fulfillmentId: "fulfill-1" },
    ] };
    renderPage();
    expect(screen.getByText("Authorized processing activity")).toBeTruthy();
    expect(screen.getByRole("link", { name: "View REQ-001" }).getAttribute("href")).toBe("/fulfillment/fulfill-1");
  });
  it("labels the global scope", () => {
    state.data!.accessScope = "Global";
    renderPage();
    expect(screen.getByText("Global requisition activity")).toBeTruthy();
  });
});
