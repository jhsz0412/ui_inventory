import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import RequisitionOverviewPage from "@/features/requisitions/pages/RequisitionOverviewPage";
import type { RequisitionOverview } from "@/features/requisitions/api/requisition-overview-api";

const state = vi.hoisted(() => ({
  data: undefined as RequisitionOverview | undefined,
  isPending: false, isError: false, isFetching: false, refetch: vi.fn(),
}));
vi.mock("@/features/requisitions/hooks/use-requisition-overview", () => ({ useRequisitionOverview: () => state }));
vi.mock("@/features/auth/hooks/use-permissions", () => ({ usePermissions: () => ({ hasPermission: () => true }) }));

function renderPage() { return render(<MemoryRouter initialEntries={["/requisitions/overview"]}><RequisitionOverviewPage /></MemoryRouter>); }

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
  it("keeps all workspace views available when there are no requisitions", () => {
    renderPage();
    expect(screen.getByText("No requisitions are available in your access scope.")).toBeTruthy();
    const workspace = within(screen.getByRole("navigation", { name: "Requisitions workspace" }));
    expect(workspace.getByRole("link", { name: "Overview" }).getAttribute("aria-current")).toBe("page");
    expect(workspace.getByRole("link", { name: "Requisitions" }).getAttribute("href")).toBe("/requisitions");
    expect(workspace.getByRole("link", { name: "Tracking" }).getAttribute("href")).toBe("/requisitions/tracking");
    expect(workspace.getByRole("link", { name: "History" }).getAttribute("href")).toBe("/requisitions/history");
    expect(workspace.getByRole("link", { name: "Requisitions" }).getAttribute("aria-current")).toBeNull();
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
