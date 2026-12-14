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

vi.mock("@/features/deliveries/pages/DeliveriesPage", () => ({
  default: () => <h1>Deliveries page</h1>,
}));

vi.mock("@/components/shared/PlaceholderPage", () => ({
  default: () => <h1>Placeholder page</h1>,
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

describe("delivery route protection", () => {
  it("shows Forbidden without deliveries.read", () => {
    renderAt("/deliveries", ["requisitions.read"]);

    expect(
      screen.getByText("You do not have permission to view this page"),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "Deliveries page" }),
    ).toBeNull();
  });

  it("does not treat a read permission as a delivery write", () => {
    renderAt("/deliveries", ["deliveries.read"]);

    expect(
      screen.getByRole("heading", { name: "Deliveries page" }),
    ).toBeTruthy();
  });
});
