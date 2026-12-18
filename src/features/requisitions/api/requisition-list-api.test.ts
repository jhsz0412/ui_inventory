import { beforeEach, expect, it, vi } from "vitest";
import { getRequisitionList } from "@/features/requisitions/api/requisition-list-api";
import { defaultRequisitionListFilters } from "@/features/requisitions/types/requisition-list";

const apiRequest = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }));
vi.mock("@/services/api-client", () => ({ apiRequest }));
beforeEach(() => apiRequest.mockClear());

it("encodes search, scope-independent filters and paging without a client department override", async () => {
  await getRequisitionList({ ...defaultRequisitionListFilters, search: "paper & pens", approvalStatus: "InProgress", creatorId: "creator-1", page: 2 });
  const url = new URL(apiRequest.mock.calls[0][0], "http://localhost");
  expect(url.pathname).toBe("/api/requisitions");
  expect(url.searchParams.get("paged")).toBe("true");
  expect(url.searchParams.get("search")).toBe("paper & pens");
  expect(url.searchParams.get("approvalStatus")).toBe("InProgress");
  expect(url.searchParams.get("creatorId")).toBe("creator-1");
  expect(url.searchParams.get("page")).toBe("2");
  expect(url.searchParams.get("pageSize")).toBe("25");
  expect(url.searchParams.has("departmentId")).toBe(false);
  expect(url.searchParams.has("fiscalYearId")).toBe(false);
});
