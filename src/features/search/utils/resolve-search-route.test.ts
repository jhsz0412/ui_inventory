import { describe, expect, it } from "vitest";

import type { SearchResultItem } from "@/features/search/types/search";
import { resolveSearchRoute } from "@/features/search/utils/resolve-search-route";

function item(overrides: Partial<SearchResultItem>): SearchResultItem {
  return {
    id: "11111111-1111-1111-1111-111111111111",
    type: "page",
    title: "Title",
    description: "",
    module: "Pages",
    icon: "",
    route: null,
    ...overrides,
  };
}

describe("resolveSearchRoute", () => {
  it("accepts an internal page route from the backend menu", () => {
    expect(
      resolveSearchRoute(item({ type: "page", route: "/inventory/items/" })),
    ).toBe("/inventory/items");
  });

  it("rejects external or unsafe page routes", () => {
    expect(
      resolveSearchRoute(item({ type: "page", route: "https://evil.test" })),
    ).toBeNull();
    expect(
      resolveSearchRoute(item({ type: "page", route: "//evil.test" })),
    ).toBeNull();
    expect(
      resolveSearchRoute(item({ type: "page", route: null })),
    ).toBeNull();
  });

  it("resolves record routes from validated identifiers", () => {
    const id = "abcdefab-cdef-abcd-efab-cdefabcdefab";

    expect(resolveSearchRoute(item({ type: "requisition", id }))).toBe(
      `/requisitions/${id}`,
    );
    expect(resolveSearchRoute(item({ type: "employee", id }))).toBe(
      `/organization/employees?employeeId=${id}`,
    );
    expect(resolveSearchRoute(item({ type: "ppmp", id }))).toBe(
      `/planning/ppmps/${id}`,
    );
    expect(resolveSearchRoute(item({ type: "inventory-item", id: "not-a-guid" }))).toBe(
      "/inventory/items",
    );
    expect(resolveSearchRoute(item({ type: "delivery", id: "not-a-guid" }))).toBe(
      "/deliveries",
    );
    expect(resolveSearchRoute(item({ type: "department", id: "not-a-guid" }))).toBe(
      "/organization/departments",
    );
  });

  it("rejects record routes with invalid identifiers and unknown types", () => {
    expect(
      resolveSearchRoute(item({ type: "requisition", id: "not-a-guid" })),
    ).toBeNull();
    expect(
      resolveSearchRoute(item({ type: "employee", id: "../../admin" })),
    ).toBeNull();
    expect(resolveSearchRoute(item({ type: "unknown" }))).toBeNull();
  });
});
