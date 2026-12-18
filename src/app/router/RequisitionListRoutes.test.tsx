import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import AppRouter from "@/app/router/AppRouter";
import { AuthContext, type AuthContextValue } from "@/features/auth/hooks/auth-context";

vi.mock("@/components/layout/AppLayout", async () => {
  const { Outlet } = await import("react-router-dom");
  return { default: () => <Outlet /> };
});
vi.mock("@/features/requisitions/pages/RequisitionsPage", () => ({
  default: () => <h1>Department Requisitions</h1>,
}));

function renderList(permissions: string[]) {
  window.history.pushState({}, "", "/requisitions");
  const value: AuthContextValue = {
    user: { id: "user-1", employeeId: "employee-1", userName: "tester", email: "tester@example.com" },
    accessToken: `header.${btoa(JSON.stringify({ permission: permissions }))}.signature`,
    isAuthenticated: true, isInitializing: false, login: vi.fn(), logout: vi.fn(),
  };
  render(<AuthContext.Provider value={value}><AppRouter /></AuthContext.Provider>);
}

describe("Department Requisitions route", () => {
  it("rejects an authenticated user without requisitions.read", () => {
    renderList(["fulfillment.read"]);
    expect(screen.getByText("You do not have permission to view this page")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Department Requisitions" })).toBeNull();
  });
  it("allows a user with requisitions.read", () => {
    renderList(["requisitions.read"]);
    expect(screen.getByRole("heading", { name: "Department Requisitions" })).toBeTruthy();
  });
});
