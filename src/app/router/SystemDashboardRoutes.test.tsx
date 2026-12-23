import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import AppRouter from "@/app/router/AppRouter";
import { AuthContext } from "@/features/auth/hooks/auth-context";
import type { AuthContextValue } from "@/features/auth/hooks/auth-context";

vi.mock("@/components/layout/AppLayout", async () => {
  const { Outlet } = await import("react-router-dom");

  return { default: () => <Outlet /> };
});

vi.mock("@/features/system-dashboard/pages/SystemDashboardPage", () => ({
  default: () => <h1>System dashboard page</h1>,
}));

function encodeBase64Url(value: string): string {
  return btoa(value)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function makeToken(permissions: string[]): string {
  return `header.${encodeBase64Url(
    JSON.stringify({ permission: permissions }),
  )}.signature`;
}

function renderAt(path: string, permissions: string[]) {
  window.history.pushState({}, "", path);

  const value: AuthContextValue = {
    user: {
      id: "user-1",
      employeeId: "employee-1",
      userName: "admin",
      email: "admin@example.com",
    },
    accessToken: makeToken(permissions),
    isAuthenticated: true,
    isInitializing: false,
    login: vi.fn(),
    logout: vi.fn(),
  };

  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    );
  }

  return render(
    <Wrapper>
      <AppRouter />
    </Wrapper>,
  );
}

beforeEach(() => {
  window.history.pushState({}, "", "/");
});

describe("system dashboard route protection", () => {
  it("renders the system dashboard with system.dashboard.read", () => {
    renderAt("/system-dashboard", ["system.dashboard.read"]);

    expect(
      screen.getByRole("heading", { name: "System dashboard page" }),
    ).toBeTruthy();
  });

  it("shows Forbidden for a user without system.dashboard.read", () => {
    renderAt("/system-dashboard", ["employees.read"]);

    expect(
      screen.getByText("You do not have permission to view this page"),
    ).toBeTruthy();
    expect(
      screen.getByText(/requires the system\.dashboard\.read permission/),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "System dashboard page" }),
    ).toBeNull();
  });
});
