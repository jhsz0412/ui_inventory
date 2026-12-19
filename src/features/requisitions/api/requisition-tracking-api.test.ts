import { beforeEach, expect, it, vi } from "vitest";
import * as trackingApi from "@/features/requisitions/api/requisition-tracking-api";
import { defaultTrackingFilters } from "@/features/requisitions/types/requisition-tracking";

const apiRequest = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }));
vi.mock("@/services/api-client", () => ({ apiRequest }));
beforeEach(() => apiRequest.mockClear());

it("encodes read-only tracking filters without a department override", async () => {
  await trackingApi.getRequisitionTracking({ ...defaultTrackingFilters, search: "CS-26 &", progress: "Receiving", page: 2 });
  const url = new URL(apiRequest.mock.calls[0][0], "http://localhost");
  expect(url.pathname).toBe("/api/requisitions/tracking");
  expect(url.searchParams.get("search")).toBe("CS-26 &");
  expect(url.searchParams.get("progress")).toBe("Receiving");
  expect(url.searchParams.get("page")).toBe("2");
  expect(url.searchParams.has("departmentId")).toBe(false);
  expect(Object.keys(trackingApi)).toEqual(["getRequisitionTracking", "getRequisitionTrackingDetail"]);
});
it("loads details through the authorized read-only tracking endpoint", async () => {
  await trackingApi.getRequisitionTrackingDetail("req-1");
  expect(apiRequest).toHaveBeenCalledWith("/api/requisitions/tracking/req-1");
});
