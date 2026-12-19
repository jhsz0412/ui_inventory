import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";

import AppHeader from "@/components/layout/AppHeader";

vi.mock("@/features/menu/hooks/use-menu-items", () => ({
  useMenuItems: () => ({
    data: [],
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/features/auth/hooks/use-auth", () => ({
  useAuth: () => ({
    user: {
      id: "user-1",
      employeeId: "employee-1",
      userName: "Test User",
      email: "test@example.com",
    },
    logout: vi.fn(),
  }),
}));

vi.mock("@/features/organization/employees/hooks/use-employees", () => ({
  useCurrentEmployee: () => ({
    data: undefined,
  }),
}));

vi.mock("@/features/organization/users/components/ChangePasswordForm", () => ({
  default: () => null,
}));

vi.mock("@/features/search/api/search-api", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/features/search/api/search-api")>();

  return {
    ...actual,
    searchAll: vi.fn().mockResolvedValue({ query: "", items: [] }),
  };
});

function renderHeader() {
  return render(
    <MemoryRouter>
      <AppHeader onMenuClick={vi.fn()} />
    </MemoryRouter>,
  );
}

function searchBox() {
  return screen.queryByRole("combobox", {
    name: "Search pages and records",
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AppHeader universal search trigger", () => {
  it("opens the command palette from the search trigger", async () => {
    renderHeader();

    fireEvent.click(screen.getByRole("button", { name: "Open search" }));

    await waitFor(() => {
      expect(searchBox()).toBeTruthy();
    });
  });

  it("opens the command palette with Ctrl + K", async () => {
    renderHeader();

    fireEvent.keyDown(window, { key: "k", ctrlKey: true });

    await waitFor(() => {
      expect(searchBox()).toBeTruthy();
    });
  });

  it("supports Meta + K for macOS", async () => {
    renderHeader();

    fireEvent.keyDown(window, { key: "k", metaKey: true });

    await waitFor(() => {
      expect(searchBox()).toBeTruthy();
    });
  });

  it("does not open the palette when typing Ctrl + K in an input", () => {
    render(
      <MemoryRouter>
        <AppHeader onMenuClick={vi.fn()} />
        <input aria-label="Other input" />
      </MemoryRouter>,
    );

    const otherInput = screen.getByLabelText("Other input");
    otherInput.focus();

    fireEvent.keyDown(otherInput, { key: "k", ctrlKey: true });

    expect(searchBox()).toBeNull();
  });

  it("closes the command palette on Escape", async () => {
    renderHeader();

    fireEvent.click(screen.getByRole("button", { name: "Open search" }));

    const input = await waitFor(() => {
      const box = searchBox();
      expect(box).toBeTruthy();
      return box as HTMLElement;
    });

    fireEvent.keyDown(input, { key: "Escape" });

    await waitFor(() => {
      expect(searchBox()).toBeNull();
    });
  });
});
