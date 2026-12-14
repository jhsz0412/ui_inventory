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

vi.mock("@/features/planning/pages/FiscalYearsPage", () => ({
  default: () => <h1>Fiscal years page</h1>,
}));

vi.mock("@/features/planning/pages/PpmpsPage", () => ({
  default: () => <h1>PPMPS page</h1>,
}));

vi.mock("@/features/planning/pages/PpmpDetailsPage", () => ({
  default: () => <h1>PPMP details page</h1>,
}));

vi.mock("@/features/planning/pages/PpmpUtilizationPage", () => ({
  default: () => <h1>PPMP utilization page</h1>,
}));

vi.mock("@/features/requisitions/pages/RequisitionsPage", () => ({
  default: () => <h1>Requisitions page</h1>,
}));

vi.mock("@/features/requisitions/pages/RequisitionDetailsPage", () => ({
  default: () => <h1>Requisition details page</h1>,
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

function expectForbidden() {
  expect(
    screen.getByText("You do not have permission to view this page"),
  ).toBeTruthy();
}

beforeEach(() => {
  window.history.pushState({}, "", "/");
});

describe("planning and requisition route protection", () => {
  it.each([
    "/planning/fiscal-years",
    "/planning/ppmps",
    "/planning/ppmps/ppmp-1",
    "/planning/ppmps/ppmp-1/utilization",
    "/requisitions",
    "/requisitions/requisition-1",
  ])("shows Forbidden for %s without a matching permission", (path) => {
    renderAt(path, ["inventory.items.read"]);

    expectForbidden();
  });

  it("renders fiscal years with planning.fiscal-years.read", () => {
    renderAt("/planning/fiscal-years", ["planning.fiscal-years.read"]);

    expect(
      screen.getByRole("heading", { name: "Fiscal years page" }),
    ).toBeTruthy();
  });

  it("renders PPMP pages with planning.ppmp.read", () => {
    renderAt("/planning/ppmps", ["planning.ppmp.read"]);

    expect(screen.getByRole("heading", { name: "PPMPS page" })).toBeTruthy();
  });

  it("renders PPMP details with planning.ppmp.read", () => {
    renderAt("/planning/ppmps/ppmp-1", ["planning.ppmp.read"]);

    expect(
      screen.getByRole("heading", { name: "PPMP details page" }),
    ).toBeTruthy();
  });

  it("requires the utilization permission instead of PPMP read alone", () => {
    renderAt("/planning/ppmps/ppmp-1/utilization", ["planning.ppmp.read"]);

    expectForbidden();
    expect(
      screen.queryByRole("heading", { name: "PPMP utilization page" }),
    ).toBeNull();
  });

  it("renders utilization with planning.ppmp.utilization.read", () => {
    renderAt("/planning/ppmps/ppmp-1/utilization", [
      "planning.ppmp.utilization.read",
    ]);

    expect(
      screen.getByRole("heading", { name: "PPMP utilization page" }),
    ).toBeTruthy();
  });

  it("renders requisitions with requisitions.read", () => {
    renderAt("/requisitions", ["requisitions.read"]);

    expect(
      screen.getByRole("heading", { name: "Requisitions page" }),
    ).toBeTruthy();
  });

  it("renders requisition details with requisitions.read", () => {
    renderAt("/requisitions/requisition-1", ["requisitions.read"]);

    expect(
      screen.getByRole("heading", { name: "Requisition details page" }),
    ).toBeTruthy();
  });
});
