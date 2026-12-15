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

vi.mock("@/features/approvals/pages/ApprovalWorkflowsPage", () => ({
  default: () => <h1>Requisition approval workflows page</h1>,
}));

vi.mock("@/features/approvals/pages/ApprovalInboxPage", () => ({
  default: () => <h1>Approval inbox page</h1>,
}));

vi.mock("@/features/approvals/pages/ApprovalDetailsPage", () => ({
  default: () => <h1>Approval details page</h1>,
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

describe("approval routes", () => {
  it("renders the workflows page with approvals.workflows.read", () => {
    renderAt("/approvals/workflows", ["approvals.workflows.read"]);

    expect(
      screen.getByRole("heading", { name: "Requisition approval workflows page" }),
    ).toBeTruthy();
  });

  it("renders the inbox page with approvals.inbox.read", () => {
    renderAt("/approvals/inbox", ["approvals.inbox.read"]);

    expect(
      screen.getByRole("heading", { name: "Approval inbox page" }),
    ).toBeTruthy();
  });

  it("renders the approval details page with approvals.inbox.read", () => {
    renderAt("/approvals/inbox/11111111-1111-1111-1111-111111111111", [
      "approvals.inbox.read",
    ]);

    expect(
      screen.getByRole("heading", { name: "Approval details page" }),
    ).toBeTruthy();
  });

  it("shows Forbidden without approvals.workflows.read", () => {
    renderAt("/approvals/workflows", ["approvals.inbox.read"]);

    expect(
      screen.getByText("You do not have permission to view this page"),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "Requisition approval workflows page" }),
    ).toBeNull();
  });

  it("shows Forbidden without approvals.inbox.read", () => {
    renderAt("/approvals/inbox", ["approvals.workflows.read"]);

    expect(
      screen.getByText("You do not have permission to view this page"),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "Approval inbox page" }),
    ).toBeNull();
  });
});
