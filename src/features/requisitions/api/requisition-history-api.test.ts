import { expect, it, vi } from "vitest";
import * as historyApi from "@/features/requisitions/api/requisition-history-api";
import { defaultHistoryFilters } from "@/features/requisitions/types/requisition-history";
const apiRequest = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }));
vi.mock("@/services/api-client", () => ({ apiRequest }));
it("sends encoded filters without department or actor scope overrides", async () => {
  await historyApi.getRequisitionHistory({ ...defaultHistoryFilters, search: "CS &", action: "StepApproved", creatorId: "creator", page: 2 });
  const url = new URL(apiRequest.mock.calls.at(-1)![0], "http://localhost");
  expect(url.pathname).toBe("/api/requisitions/history"); expect(url.searchParams.get("search")).toBe("CS &");
  expect(url.searchParams.get("creatorId")).toBe("creator"); expect(url.searchParams.get("action")).toBe("StepApproved");
  expect(url.searchParams.get("page")).toBe("2"); expect(url.searchParams.has("departmentId")).toBe(false);
  expect(Object.keys(historyApi)).toEqual(["getRequisitionHistory", "getRequisitionHistoryDetail"]);
});
it("loads paginated detail history using a read-only endpoint", async () => {
  await historyApi.getRequisitionHistoryDetail("req-1", defaultHistoryFilters);
  const url = new URL(apiRequest.mock.calls.at(-1)![0], "http://localhost");
  expect(url.pathname).toBe("/api/requisitions/history/req-1"); expect(url.searchParams.get("pageSize")).toBe("25");
});
