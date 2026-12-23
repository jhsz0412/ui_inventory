import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

import SystemDashboardPage from "@/features/system-dashboard/pages/SystemDashboardPage";
import type { SystemDashboard } from "@/features/system-dashboard/types/system-dashboard";
import { ApiError } from "@/services/api-error";

const dashboardState = vi.hoisted(() => ({
  data: undefined as SystemDashboard | undefined,
  isPending: false,
  isFetching: false,
  isError: false,
  error: null as unknown,
  refetch: vi.fn(),
}));

vi.mock("@/features/system-dashboard/hooks/use-system-dashboard", () => ({
  useSystemDashboard: () => dashboardState,
}));

function buildDashboard(
  overrides: Partial<SystemDashboard> = {},
): SystemDashboard {
  return {
    generatedAtUtc: "2026-12-23T08:30:00Z",
    overallStatus: "Healthy",
    application: {
      name: "InventoryManagement.Api",
      version: "1.0.0",
      environment: "Production",
      runtime: ".NET 10.0.0",
      operatingSystem: "Windows",
      uptimeSeconds: 93_784,
      swaggerEnabled: false,
    },
    health: {
      status: "Healthy",
      durationMs: 18.4,
      checks: [
        {
          name: "sqlserver",
          status: "Healthy",
          description: "SQL Server is reachable.",
          durationMs: 12.5,
        },
        {
          name: "redis",
          status: "Healthy",
          description: "Redis cache is reachable.",
          durationMs: 5.9,
        },
      ],
    },
    database: {
      provider: "SQL Server",
      configured: true,
      server: "db.internal",
      database: "InventoryDb",
      authentication: "SQL Server Authentication",
      status: "Healthy",
      latencyMs: 12.5,
      description: "SQL Server is reachable.",
    },
    cache: {
      provider: "Redis",
      mode: "Redis distributed cache",
      configured: true,
      endpoint: "redis.internal:6379",
      status: "Healthy",
      latencyMs: 5.9,
      failureBehavior:
        "Cache failures are logged and treated as misses; requests continue using SQL Server.",
      description: "Redis cache is reachable.",
    },
    realtime: {
      hubPath: "/hubs/notifications",
      backplane: "Redis",
      scaleOutEnabled: true,
      channelPrefix: "InventoryManagement",
      status: "Healthy",
      description:
        "SignalR is configured to fan out notifications across API replicas through Redis.",
    },
    security: {
      authentication: "JWT Bearer",
      accessTokenLifetimeMinutes: 15,
      corsAllowedOrigins: ["https://inventory.example.com"],
      rateLimiting: {
        enabled: true,
        globalPermitLimit: 120,
        globalWindowSeconds: 60,
        authPermitLimit: 10,
        authWindowSeconds: 60,
      },
      httpsRedirectionEnabled: true,
      hstsEnabled: true,
      securityHeadersEnabled: true,
      forwardedHeaders: {
        knownProxies: ["10.0.0.10"],
        knownNetworks: ["172.28.0.0/16"],
      },
      dataProtection: {
        persistentKeyRing: true,
        keyStorage: "File system",
      },
      swaggerEnabled: false,
    },
    services: [
      {
        key: "api",
        name: "API Host",
        category: "Core",
        status: "Healthy",
        description: "ASP.NET Core Web API is accepting requests.",
      },
      {
        key: "sqlserver",
        name: "SQL Server",
        category: "Data",
        status: "Healthy",
        description: "SQL Server is reachable.",
      },
      {
        key: "cache",
        name: "Redis Cache",
        category: "Caching",
        status: "Healthy",
        description: "Redis cache is reachable.",
      },
    ],
    ...overrides,
  };
}

function resetState() {
  dashboardState.data = undefined;
  dashboardState.isPending = false;
  dashboardState.isFetching = false;
  dashboardState.isError = false;
  dashboardState.error = null;
  dashboardState.refetch.mockReset();
}

beforeEach(resetState);

describe("SystemDashboardPage", () => {
  it("renders API, database, cache, realtime, health, services, and configuration details", () => {
    dashboardState.data = buildDashboard();

    render(<SystemDashboardPage />);

    expect(
      screen.getByRole("heading", { name: "System Dashboard" }),
    ).toBeTruthy();
    expect(screen.getByText("All systems operational")).toBeTruthy();

    expect(screen.getByRole("heading", { name: "API Host" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Database" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Cache" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Realtime" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Health checks" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Services" })).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Security & configuration" }),
    ).toBeTruthy();

    expect(screen.getByText("db.internal")).toBeTruthy();
    expect(screen.getByText("InventoryDb")).toBeTruthy();
    expect(screen.getByText("redis.internal:6379")).toBeTruthy();
    expect(screen.getByText("/hubs/notifications")).toBeTruthy();
    expect(screen.getByText("https://inventory.example.com")).toBeTruthy();
    expect(screen.getByText("10.0.0.10")).toBeTruthy();
    expect(screen.getByText("172.28.0.0/16")).toBeTruthy();
    expect(screen.getByText(/Global 120\/60s/)).toBeTruthy();
    expect(screen.getByText("15 minutes")).toBeTruthy();
  });

  it("refreshes the dashboard when Refresh is clicked", () => {
    dashboardState.data = buildDashboard();

    render(<SystemDashboardPage />);
    fireEvent.click(screen.getByRole("button", { name: "Refresh" }));

    expect(dashboardState.refetch).toHaveBeenCalledTimes(1);
  });

  it("shows a loading state while the dashboard is pending", () => {
    dashboardState.isPending = true;

    render(<SystemDashboardPage />);

    expect(screen.getByText("Loading system status...")).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "System Dashboard" }),
    ).toBeTruthy();
  });

  it("shows an error state with retry when loading fails", () => {
    dashboardState.isError = true;
    dashboardState.error = new ApiError(
      "System status endpoint unavailable.",
      503,
    );

    render(<SystemDashboardPage />);

    expect(
      screen.getByRole("heading", { name: "Unable to load system dashboard" }),
    ).toBeTruthy();
    expect(screen.getByText("System status endpoint unavailable.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(dashboardState.refetch).toHaveBeenCalledTimes(1);
  });

  it("shows degraded status for the overall system and cache", () => {
    const base = buildDashboard();
    dashboardState.data = {
      ...base,
      overallStatus: "Degraded",
      health: {
        ...base.health,
        status: "Degraded",
        checks: [
          base.health.checks[0],
          {
            name: "redis",
            status: "Degraded",
            description: "Redis cache probe timed out.",
            durationMs: 3004,
          },
        ],
      },
      cache: {
        ...base.cache,
        status: "Degraded",
        description: "Redis cache probe timed out.",
      },
      realtime: {
        ...base.realtime,
        status: "Degraded",
      },
    };

    render(<SystemDashboardPage />);

    expect(
      screen.getByText("Running with degraded dependencies"),
    ).toBeTruthy();
    expect(
      screen.getAllByText("Redis cache probe timed out.").length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Degraded").length).toBeGreaterThanOrEqual(4);
  });
});
