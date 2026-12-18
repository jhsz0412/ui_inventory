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

vi.mock("@/features/fulfillment/pages/FulfillmentQueuePage", () => ({
  default: () => <h1>Fulfillment queue page</h1>,
}));

vi.mock("@/features/fulfillment/pages/FulfillmentProcessingPage", () => ({
  default: () => <h1>Fulfillment processing page</h1>,
}));

vi.mock("@/features/fulfillment/pages/DeliveryDispatchPage", () => ({
  default: () => <h1>Delivery dispatch page</h1>,
}));

vi.mock("@/features/fulfillment/pages/ReceivingExceptionsPage", () => ({
  default: () => <h1>Receiving exceptions page</h1>,
}));

vi.mock("@/features/fulfillment/pages/FulfillmentDetailsPage", () => ({
  default: () => <h1>Fulfillment details page</h1>,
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

describe("delivery and fulfillment route protection", () => {
  it.each([
    ["/fulfillment", "Fulfillment queue page"],
    ["/fulfillment/processing", "Fulfillment processing page"],
    ["/fulfillment/receiving", "Receiving exceptions page"],
    ["/fulfillment/fulfillment-1", "Fulfillment details page"],
  ])("renders %s with fulfillment.read", (path, heading) => {
    renderAt(path, ["fulfillment.read"]);

    expect(screen.getByRole("heading", { name: heading })).toBeTruthy();
  });

  it("requires Delivery read access for the operational dispatch route", () => {
    renderAt("/fulfillment/dispatch", ["fulfillment.read"]);

    expect(screen.getByText("You do not have permission to view this page")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Delivery dispatch page" })).toBeNull();
  });

  it("opens dispatch with deliveries.read and no separate Fulfillment permission", () => {
    renderAt("/fulfillment/dispatch", ["deliveries.read"]);

    expect(screen.getByRole("heading", { name: "Delivery dispatch page" })).toBeTruthy();
  });

  it("shows Forbidden without fulfillment.read", () => {
    renderAt("/fulfillment", ["requisitions.read"]);

    expect(
      screen.getByText("You do not have permission to view this page"),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "Fulfillment queue page" }),
    ).toBeNull();
  });

  it("protects the operational placeholder routes with fulfillment.read", () => {
    renderAt("/fulfillment/processing", ["deliveries.read"]);

    expect(
      screen.getByText("You do not have permission to view this page"),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: "Fulfillment processing page" }),
    ).toBeNull();
  });
});
