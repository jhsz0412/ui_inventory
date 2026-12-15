import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";

import CommandPalette from "@/features/search/components/CommandPalette";
import { searchAll } from "@/features/search/api/search-api";
import type {
  SearchResponse,
  SearchResultItem,
} from "@/features/search/types/search";

vi.mock("@/features/search/api/search-api", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/features/search/api/search-api")>();

  return {
    ...actual,
    searchAll: vi.fn(),
  };
});

const mockSearchAll = vi.mocked(searchAll);

const REQUISITION_ID = "11111111-1111-1111-1111-111111111111";
const EMPLOYEE_ID = "22222222-2222-2222-2222-222222222222";
const MENU_ID = "33333333-3333-3333-3333-333333333333";

function item(
  overrides: Partial<SearchResultItem> & Pick<SearchResultItem, "title">,
): SearchResultItem {
  return {
    id: "44444444-4444-4444-4444-444444444444",
    type: "inventory-item",
    description: "Description",
    module: "Inventory",
    icon: "package",
    route: null,
    metadata: null,
    ...overrides,
  };
}

function response(items: SearchResultItem[]): SearchResponse {
  return { query: "", items };
}

function LocationProbe() {
  const location = useLocation();
  return (
    <div data-testid="location">
      {`${location.pathname}${location.search}`}
    </div>
  );
}

function renderPalette(onOpenChange = vi.fn()) {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              <CommandPalette open onOpenChange={onOpenChange} />
              <LocationProbe />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  );

  return { onOpenChange };
}

function searchInput() {
  return screen.getByRole("combobox", {
    name: "Search pages and records",
  });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;

  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });

  return { promise, resolve, reject };
}

beforeEach(() => {
  mockSearchAll.mockReset();
});

describe("CommandPalette", () => {
  it("waits for the debounce before calling the search API", async () => {
    mockSearchAll.mockResolvedValue(response([]));

    renderPalette();
    fireEvent.change(searchInput(), { target: { value: "laptop" } });

    expect(mockSearchAll).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(mockSearchAll).toHaveBeenCalledTimes(1);
    });

    expect(mockSearchAll).toHaveBeenCalledWith(
      "laptop",
      undefined,
      expect.any(AbortSignal),
    );
  });

  it("does not search for queries shorter than two characters", async () => {
    renderPalette();
    fireEvent.change(searchInput(), { target: { value: "a" } });

    await new Promise((resolve) => window.setTimeout(resolve, 350));

    expect(mockSearchAll).not.toHaveBeenCalled();
    expect(
      screen.getByText(/Type at least 2 characters/i),
    ).toBeTruthy();
  });

  it("renders grouped results with title, description, and module label", async () => {
    mockSearchAll.mockResolvedValue(
      response([
        item({
          id: MENU_ID,
          type: "page",
          title: "Inventory Items",
          description: "Inventory / Inventory Items",
          module: "Pages",
          route: "/inventory/items",
        }),
        item({
          id: REQUISITION_ID,
          type: "requisition",
          title: "CS-26-01-001",
          description: "Office supplies",
          module: "Requisitions",
        }),
      ]),
    );

    renderPalette();
    fireEvent.change(searchInput(), { target: { value: "inventory" } });

    expect(await screen.findByText("Inventory Items")).toBeTruthy();
    expect(screen.getByText("CS-26-01-001")).toBeTruthy();
    expect(screen.getByText("Office supplies")).toBeTruthy();

    const listbox = screen.getByRole("listbox", { name: "Search results" });
    expect(within(listbox).getAllByText("Pages").length).toBeGreaterThan(0);
    expect(
      within(listbox).getAllByText("Requisitions").length,
    ).toBeGreaterThan(0);
  });

  it("navigates with arrow keys and Enter to the selected result", async () => {
    mockSearchAll.mockResolvedValue(
      response([
        item({
          id: MENU_ID,
          type: "page",
          title: "Inventory Items",
          module: "Pages",
          route: "/inventory/items",
        }),
        item({
          id: REQUISITION_ID,
          type: "requisition",
          title: "CS-26-01-001",
          module: "Requisitions",
        }),
      ]),
    );

    const { onOpenChange } = renderPalette();
    fireEvent.change(searchInput(), { target: { value: "cs" } });

    await screen.findByText("CS-26-01-001");

    fireEvent.keyDown(searchInput(), { key: "ArrowDown" });
    fireEvent.keyDown(searchInput(), { key: "Enter" });

    expect(screen.getByTestId("location").textContent).toBe(
      `/requisitions/${REQUISITION_ID}`,
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("navigates to an employee result on click", async () => {
    mockSearchAll.mockResolvedValue(
      response([
        item({
          id: EMPLOYEE_ID,
          type: "employee",
          title: "Maria Santos",
          module: "Organization",
        }),
      ]),
    );

    renderPalette();
    fireEvent.change(searchInput(), { target: { value: "maria" } });

    fireEvent.click(await screen.findByText("Maria Santos"));

    expect(screen.getByTestId("location").textContent).toBe(
      `/organization/employees?employeeId=${EMPLOYEE_ID}`,
    );
  });

  it("shows the loading state while a search is in progress", async () => {
    const pending = deferred<SearchResponse>();
    mockSearchAll.mockReturnValue(pending.promise);

    renderPalette();
    fireEvent.change(searchInput(), { target: { value: "laptop" } });

    expect((await screen.findByRole("status")).textContent).toMatch(
      /Searching/i,
    );

    pending.resolve(
      response([item({ title: "Laptop", module: "Inventory" })]),
    );

    expect(await screen.findByText("Laptop")).toBeTruthy();
  });

  it("shows the empty state when no results are returned", async () => {
    mockSearchAll.mockResolvedValue(response([]));

    renderPalette();
    fireEvent.change(searchInput(), { target: { value: "zzz" } });

    expect(
      await screen.findByText('No results found for "zzz".'),
    ).toBeTruthy();
  });

  it("shows the error state when the search request fails", async () => {
    mockSearchAll.mockRejectedValue(new Error("Search is unavailable."));

    renderPalette();
    fireEvent.change(searchInput(), { target: { value: "laptop" } });

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Search is unavailable.",
    );
  });

  it("does not show stale results from an earlier query", async () => {
    const first = deferred<SearchResponse>();
    const second = deferred<SearchResponse>();

    mockSearchAll
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    renderPalette();
    fireEvent.change(searchInput(), { target: { value: "laptop" } });

    await waitFor(() => {
      expect(mockSearchAll).toHaveBeenCalledTimes(1);
    });

    fireEvent.change(searchInput(), { target: { value: "chair" } });

    await waitFor(() => {
      expect(mockSearchAll).toHaveBeenCalledTimes(2);
    });

    first.resolve(
      response([item({ title: "Laptop", module: "Inventory" })]),
    );
    second.resolve(
      response([item({ title: "Office Chair", module: "Inventory" })]),
    );

    expect(await screen.findByText("Office Chair")).toBeTruthy();
    expect(screen.queryByText("Laptop")).toBeNull();
  });

  it("closes on Escape", async () => {
    mockSearchAll.mockResolvedValue(response([]));

    const { onOpenChange } = renderPalette();
    fireEvent.change(searchInput(), { target: { value: "laptop" } });
    fireEvent.keyDown(searchInput(), { key: "Escape" });

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("clears the input with the clear button", async () => {
    mockSearchAll.mockResolvedValue(response([]));

    renderPalette();
    const input = searchInput();
    fireEvent.change(input, { target: { value: "laptop" } });

    fireEvent.click(screen.getByRole("button", { name: "Clear search" }));

    expect((input as HTMLInputElement).value).toBe("");
  });
});
