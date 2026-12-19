import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import AppRouter from "@/app/router/AppRouter";
import { AuthContext, type AuthContextValue } from "@/features/auth/hooks/auth-context";

vi.mock("@/components/layout/AppLayout", async () => {
  const { Outlet } = await import("react-router-dom"); return { default: () => <Outlet /> };
});
vi.mock("@/features/requisitions/pages/RequisitionHistoryPage", () => ({ default: () => <h1>History page</h1> }));
function renderAt(path: string, permissions: string[]) {
  window.history.pushState({}, "", path);
  const value: AuthContextValue = { user: { id: "user", employeeId: "employee", userName: "tester", email: "test@example.com" },
    accessToken: `header.${btoa(JSON.stringify({ permission: permissions }))}.signature`,
    isAuthenticated: true, isInitializing: false, login: vi.fn(), logout: vi.fn() };
  render(<AuthContext.Provider value={value}><AppRouter /></AuthContext.Provider>);
}
describe("History routes", () => {
  it.each(["/requisitions/history", "/requisitions/history/req-1"])("requires requisitions.read for %s", path => {
    renderAt(path, ["fulfillment.read"]);
    expect(screen.getByText("You do not have permission to view this page")).toBeTruthy();
  });
  it.each(["/requisitions/history", "/requisitions/history/req-1"])("renders %s with requisitions.read", path => {
    renderAt(path, ["requisitions.read"]); expect(screen.getByRole("heading", { name: "History page" })).toBeTruthy();
  });
});
