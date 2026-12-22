import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import PositionsPage from "@/features/organization/positions/pages/PositionsPage";
import type { Position } from "@/features/organization/positions/types/position";

const hasPermissionMock = vi.hoisted(() =>
  vi.fn<(permission: string) => boolean>(),
);
const refetchPositionsMock = vi.hoisted(() => vi.fn());

const fixtures = vi.hoisted(() => ({
  positions: [
    {
      id: "pos-1",
      code: "DEV",
      name: "Developer",
      isActive: true,
      createdAtUtc: "2026-01-01T00:00:00Z",
    },
    {
      id: "pos-2",
      code: "LEGACY",
      name: "Legacy Role",
      isActive: false,
      createdAtUtc: "2026-01-02T00:00:00Z",
    },
  ] as Position[],
}));

vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({
    permissions: new Set<string>(),
    hasPermission: hasPermissionMock,
    hasAnyPermission: () => false,
    hasAllPermissions: () => false,
  }),
}));

vi.mock("@/features/organization/positions/hooks/use-positions", () => ({
  positionsQueryKey: ["organization", "positions"],
  usePositions: () => ({
    data: fixtures.positions,
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null,
    refetch: refetchPositionsMock,
  }),
  usePosition: (positionId: string) => {
    const position = fixtures.positions.find((p) => p.id === positionId);
    return {
      data: position,
      isPending: false,
      isError: false,
      isSuccess: Boolean(position),
      error: null,
      refetch: vi.fn(),
    };
  },
}));

vi.mock("@/features/organization/shared/api/directory-spreadsheet-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/organization/shared/api/directory-spreadsheet-api")>()),
  importDirectory: vi.fn(),
}));

function renderPage() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <PositionsPage />
    </QueryClientProvider>,
  );
}

function grantOnly(...permissions: string[]) {
  hasPermissionMock.mockImplementation((permission) =>
    permissions.includes(permission),
  );
}

function openRowActions(positionLabel: string) {
  fireEvent.click(
    screen.getByRole("button", {
      name: `Open menu actions for ${positionLabel}`,
    }),
  );
}

beforeEach(() => {
  hasPermissionMock.mockReset();
  refetchPositionsMock.mockReset();
});

describe("PositionsPage permission visibility", () => {
  it("keeps the directory readable while hiding management actions", async () => {
    grantOnly("positions.read");

    renderPage();

    expect(screen.getByText("Developer")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Add position" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Actions" }));
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["Export", "Refresh"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Refresh" }));
    expect(refetchPositionsMock).toHaveBeenCalledOnce();

    openRowActions("Developer");
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["View details"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "View details" }));

    const details = await screen.findByRole("dialog", {
      name: "Position details",
    });
    expect(within(details).getAllByText("DEV").length).toBeGreaterThan(0);
    expect(
      within(details).queryByRole("button", { name: "Edit position" }),
    ).toBeNull();
  });

  it("shows management actions when positions.manage is granted", () => {
    grantOnly("positions.read", "positions.manage");

    renderPage();

    expect(screen.getByRole("button", { name: "Add position" })).toBeTruthy();

    openRowActions("Developer");
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["View details", "Edit position", "Deactivate position"]);
  });
});

describe("PositionsPage status tabs and search", () => {
  it("filters by status tab and search query", () => {
    grantOnly("positions.read", "positions.manage");

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: /^Inactive/ }));
    expect(screen.getByRole("row", { name: /Legacy Role/ })).toBeTruthy();
    expect(screen.queryByRole("row", { name: /Developer/ })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /^All/ }));
    fireEvent.change(
      screen.getByLabelText("Search positions by code or name"),
      { target: { value: "DEV" } },
    );
    expect(screen.getByRole("row", { name: /Developer/ })).toBeTruthy();
    expect(screen.queryByRole("row", { name: /Legacy Role/ })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByRole("row", { name: /Legacy Role/ })).toBeTruthy();
  });
});

describe("PositionsPage dialogs and sheets", () => {
  it("opens create, edit, and status dialogs", async () => {
    grantOnly("positions.read", "positions.manage");

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Add position" }));
    expect(
      await screen.findByRole("dialog", { name: "Add position" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    openRowActions("Developer");
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit position" }));
    expect(
      await screen.findByRole("dialog", { name: "Edit position" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    openRowActions("Developer");
    fireEvent.click(
      screen.getByRole("menuitem", { name: "Deactivate position" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Deactivate position?" }),
    ).toBeTruthy();
  });
});
