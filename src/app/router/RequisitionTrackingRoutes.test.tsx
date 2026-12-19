import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import AppRouter from "@/app/router/AppRouter";
import { AuthContext, type AuthContextValue } from "@/features/auth/hooks/auth-context";

vi.mock("@/components/layout/AppLayout", async () => {
  const { Outlet } = await import("react-router-dom");
  return { default: () => <Outlet /> };
});
vi.mock("@/features/requisitions/pages/RequisitionTrackingPage", () => ({ default: () => <h1>Tracking list</h1> }));
vi.mock("@/features/requisitions/pages/RequisitionTrackingDetailsPage", () => ({ default: () => <h1>Tracking detail</h1> }));

function renderAt(path: string, permissions: string[]) {
  window.history.pushState({}, "", path);
  const value: AuthContextValue = {
    user: { id: "user-1", employeeId: "employee-1", userName: "tester", email: "tester@example.com" },
    accessToken: `header.${btoa(JSON.stringify({ permission: permissions }))}.signature`,
    isAuthenticated: true, isInitializing: false, login: vi.fn(), logout: vi.fn(),
  };
  render(<AuthContext.Provider value={value}><AppRouter /></AuthContext.Provider>);
}
describe("Tracking route guards", () => {
  it.each(["/requisitions/tracking", "/requisitions/tracking/req-1"])("denies %s without requisitions.read", path => {
    renderAt(path, ["fulfillment.read"]);
    expect(screen.getByText("You do not have permission to view this page")).toBeTruthy();
  });
  it.each([["/requisitions/tracking", "Tracking list"], ["/requisitions/tracking/req-1", "Tracking detail"]])("allows %s with requisitions.read", (path, heading) => {
    renderAt(path, ["requisitions.read"]);
    expect(screen.getByRole("heading", { name: heading })).toBeTruthy();
  });
});
