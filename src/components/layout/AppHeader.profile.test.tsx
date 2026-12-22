import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { StrictMode } from "react";

import AppHeader from "@/components/layout/AppHeader";
import { employeesQueryKey } from "@/features/organization/employees/hooks/use-employees";
import { THEME_STORAGE_KEY } from "@/features/theme/theme-store";

const mocks = vi.hoisted(() => ({ apiRequest: vi.fn(), apiDownload: vi.fn(), logout: vi.fn() }));
vi.mock("@/services/api-client", () => ({ apiRequest: mocks.apiRequest, apiDownload: mocks.apiDownload }));
vi.mock("@/features/auth/hooks/use-auth", () => ({
  useAuth: () => ({
    user: { id: "user-1", employeeId: "employee-1", userName: "Jane Doe", email: "jane@example.com" },
    logout: mocks.logout,
  }),
}));
vi.mock("@/features/menu/hooks/use-menu-items", () => ({ useMenuItems: () => ({ data: [] }) }));
vi.mock("@/features/search/components/CommandPalette", () => ({ default: () => null }));
vi.mock("@/features/organization/users/components/ChangePasswordForm", () => ({ default: () => <p>Password form</p> }));

function renderHeader() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <StrictMode>
        <MemoryRouter><AppHeader onMenuClick={vi.fn()} /></MemoryRouter>
      </StrictMode>
    </QueryClientProvider>,
  );
  return { ...view, client };
}

beforeEach(() => {
  vi.resetAllMocks();
  window.localStorage.removeItem(THEME_STORAGE_KEY);
  document.documentElement.classList.remove("dark");
  document.documentElement.removeAttribute("data-theme");
  mocks.apiRequest.mockResolvedValue({
    id: "employee-1", hasProfilePicture: true, profilePictureUpdatedAtUtc: "2026-12-19T01:00:00Z",
  });
  mocks.apiDownload.mockResolvedValue({ blob: new Blob(["photo"], { type: "image/png" }) });
  vi.stubGlobal("URL", class extends URL {
    static createObjectURL = vi.fn(() => `blob:profile-photo-${crypto.randomUUID()}`);
    static revokeObjectURL = vi.fn();
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.removeItem(THEME_STORAGE_KEY);
  document.documentElement.classList.remove("dark");
  document.documentElement.removeAttribute("data-theme");
});

describe("AppHeader employee profile picture", () => {
  it("keeps both image URLs valid when the dropdown is opened, closed, and reopened", async () => {
    renderHeader();
    await screen.findByRole("img", { name: "Jane Doe profile picture" });
    const toggle = screen.getByRole("button", { name: /Jane Doe jane@example.com/ });

    for (let attempt = 0; attempt < 2; attempt++) {
      fireEvent.click(toggle);
      const images = screen.getAllByRole("img", { name: "Jane Doe profile picture" });
      expect(images).toHaveLength(2);
      for (const image of images) {
        const source = image.getAttribute("src");
        expect(source).toMatch(/^blob:profile-photo-/);
        expect(URL.revokeObjectURL).not.toHaveBeenCalledWith(source);
      }
      fireEvent.click(screen.getByRole("button", { name: "Close profile menu" }));
    }
  });

  it("uses self-only endpoints and shows the photo in the dropdown with existing account actions", async () => {
    renderHeader();
    expect(await screen.findByRole("img", { name: "Jane Doe profile picture" })).toBeTruthy();
    expect(mocks.apiRequest).toHaveBeenCalledWith("/api/employees/me");
    expect(mocks.apiDownload).toHaveBeenCalledWith("/api/employees/me/profile-picture");
    fireEvent.click(screen.getByRole("button", { name: /Jane Doe jane@example.com/ }));
    expect(screen.getAllByRole("img", { name: "Jane Doe profile picture" })).toHaveLength(2);
    expect(screen.getByRole("menuitem", { name: "Change password" })).toBeTruthy();
    fireEvent.click(screen.getByRole("menuitem", { name: "Sign Out" }));
    await waitFor(() => expect(mocks.logout).toHaveBeenCalledOnce());
  });

  it("shows the theme toggle in the header and switches themes without a reload", async () => {
    renderHeader();
    const header = screen.getByRole("banner");
    const toggle = screen.getByRole("button", { name: "Switch to dark mode" });
    expect(header.contains(toggle)).toBe(true);

    fireEvent.click(toggle);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(
      screen.getByRole("button", { name: "Switch to light mode" }),
    ).toBeTruthy();
  });

  it("keeps initials when no photo is uploaded", async () => {
    mocks.apiRequest.mockResolvedValue({ id: "employee-1", hasProfilePicture: false });
    renderHeader();
    await waitFor(() => expect(mocks.apiRequest).toHaveBeenCalledOnce());
    expect(screen.getByText("JD")).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
    expect(mocks.apiDownload).not.toHaveBeenCalled();
  });

  it("keeps initials when the image cannot be downloaded", async () => {
    mocks.apiDownload.mockRejectedValue(new Error("Photo unavailable"));
    renderHeader();
    await waitFor(() => expect(mocks.apiDownload).toHaveBeenCalledOnce());
    expect(screen.getByText("JD")).toBeTruthy();
  });

  it("refreshes after replacement and returns to initials after removal", async () => {
    const { client } = renderHeader();
    await screen.findByRole("img", { name: "Jane Doe profile picture" });
    mocks.apiRequest.mockResolvedValue({
      id: "employee-1", hasProfilePicture: true, profilePictureUpdatedAtUtc: "2026-12-19T02:00:00Z",
    });
    await client.invalidateQueries({ queryKey: employeesQueryKey });
    await waitFor(() => expect(mocks.apiDownload).toHaveBeenCalledTimes(2));
    mocks.apiRequest.mockResolvedValue({ id: "employee-1", hasProfilePicture: false });
    await client.invalidateQueries({ queryKey: employeesQueryKey });
    await waitFor(() => expect(screen.queryByRole("img")).toBeNull());
    expect(screen.getByText("JD")).toBeTruthy();
  });
});
