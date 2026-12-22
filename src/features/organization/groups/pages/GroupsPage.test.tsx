import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import GroupsPage from "@/features/organization/groups/pages/GroupsPage";
import type { Group } from "@/features/organization/groups/types/group";
import type { GroupMember } from "@/features/organization/groups/types/group-member";

const hasPermissionMock = vi.hoisted(() =>
  vi.fn<(permission: string) => boolean>(),
);
const refetchGroupsMock = vi.hoisted(() => vi.fn());

const fixtures = vi.hoisted(() => ({
  groups: [
    {
      id: "grp-1",
      code: "OPS",
      name: "Operations",
      isActive: true,
      createdAtUtc: "2026-01-01T00:00:00Z",
    },
    {
      id: "grp-2",
      code: "ARC",
      name: "Archive Team",
      isActive: false,
      createdAtUtc: "2026-01-02T00:00:00Z",
    },
  ] as Group[],
  members: [
    {
      employeeId: "emp-1",
      employeeNumber: "EMP-001",
      firstName: "Jane",
      lastName: "Doe",
      departmentId: "dept-1",
    },
  ] as GroupMember[],
  employees: [
    {
      id: "emp-1",
      employeeNumber: "EMP-001",
      firstName: "Jane",
      lastName: "Doe",
      isActive: true,
    },
  ],
  departments: [{ id: "dept-1", code: "IT", name: "IT Department", isActive: true }],
}));

vi.mock("@/features/auth/hooks/use-permissions", () => ({
  usePermissions: () => ({
    permissions: new Set<string>(),
    hasPermission: hasPermissionMock,
    hasAnyPermission: () => false,
    hasAllPermissions: () => false,
  }),
}));

vi.mock("@/features/organization/groups/hooks/use-groups", () => ({
  groupsQueryKey: ["organization", "groups"],
  useGroups: () => ({
    data: fixtures.groups,
    isPending: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    error: null,
    refetch: refetchGroupsMock,
  }),
  useGroup: (groupId: string) => {
    const group = fixtures.groups.find((g) => g.id === groupId);
    return {
      data: group,
      isPending: false,
      isError: false,
      isSuccess: Boolean(group),
      error: null,
      refetch: vi.fn(),
    };
  },
}));

vi.mock("@/features/organization/groups/hooks/use-group-members", () => ({
  groupMembersQueryKey: (groupId: string) => ["organization", "groups", groupId, "members"],
  useGroupMembers: () => ({
    data: fixtures.members,
    isPending: false,
    isError: false,
    isSuccess: true,
    error: null,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/features/organization/employees/hooks/use-employees", () => ({
  useEmployees: () => ({
    data: fixtures.employees,
    isPending: false,
    isError: false,
    isSuccess: true,
  }),
}));

vi.mock("@/features/organization/departments/hooks/use-departments", () => ({
  useDepartments: () => ({
    data: fixtures.departments,
    isPending: false,
    isError: false,
    isSuccess: true,
  }),
}));

vi.mock("@/features/organization/shared/api/directory-spreadsheet-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/organization/shared/api/directory-spreadsheet-api")>()),
  importDirectory: vi.fn(),
}));

function renderPage() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <GroupsPage />
    </QueryClientProvider>,
  );
}

function grantOnly(...permissions: string[]) {
  hasPermissionMock.mockImplementation((permission) =>
    permissions.includes(permission),
  );
}

function openRowActions(groupLabel: string) {
  fireEvent.click(
    screen.getByRole("button", {
      name: `Open menu actions for ${groupLabel}`,
    }),
  );
}

beforeEach(() => {
  hasPermissionMock.mockReset();
  refetchGroupsMock.mockReset();
});

describe("GroupsPage permission visibility", () => {
  it("keeps the directory readable while hiding management actions", async () => {
    grantOnly("groups.read");

    renderPage();

    expect(screen.getByText("Operations")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Add group" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Actions" }));
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["Export", "Refresh"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "Refresh" }));
    expect(refetchGroupsMock).toHaveBeenCalledOnce();

    openRowActions("Operations");
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual(["View details"]);
    fireEvent.click(screen.getByRole("menuitem", { name: "View details" }));

    const details = await screen.findByRole("dialog", { name: "Group details" });
    expect(within(details).getAllByText("OPS").length).toBeGreaterThan(0);
    expect(
      within(details).queryByRole("button", { name: "Manage members" }),
    ).toBeNull();
    expect(
      within(details).queryByRole("button", { name: "Edit group" }),
    ).toBeNull();
  });

  it("shows management actions when groups.manage is granted", () => {
    grantOnly("groups.read", "groups.manage");

    renderPage();

    expect(screen.getByRole("button", { name: "Add group" })).toBeTruthy();

    openRowActions("Operations");
    expect(
      screen.getAllByRole("menuitem").map((item) => item.textContent),
    ).toEqual([
      "View details",
      "Manage members",
      "Edit group",
      "Deactivate group",
    ]);
  });
});

describe("GroupsPage status tabs and search", () => {
  it("filters by status tab and search query", () => {
    grantOnly("groups.read", "groups.manage");

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: /^Inactive/ }));
    expect(screen.getByRole("row", { name: /Archive Team/ })).toBeTruthy();
    expect(screen.queryByRole("row", { name: /Operations/ })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /^All/ }));
    fireEvent.change(
      screen.getByLabelText("Search groups by code or name"),
      { target: { value: "OPS" } },
    );
    expect(screen.getByRole("row", { name: /Operations/ })).toBeTruthy();
    expect(screen.queryByRole("row", { name: /Archive Team/ })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByRole("row", { name: /Archive Team/ })).toBeTruthy();
  });
});

describe("GroupsPage dialogs and sheets", () => {
  it("opens create, edit, status dialogs and details/members sheets", async () => {
    grantOnly("groups.read", "groups.manage");

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Add group" }));
    expect(
      await screen.findByRole("dialog", { name: "Add group" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    openRowActions("Operations");
    fireEvent.click(screen.getByRole("menuitem", { name: "Edit group" }));
    expect(
      await screen.findByRole("dialog", { name: "Edit group" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    openRowActions("Operations");
    fireEvent.click(screen.getByRole("menuitem", { name: "Deactivate group" }));
    expect(
      await screen.findByRole("dialog", { name: "Deactivate group?" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    openRowActions("Operations");
    fireEvent.click(screen.getByRole("menuitem", { name: "Manage members" }));
    const membersSheet = await screen.findByRole("dialog", {
      name: "Group members",
    });
    expect(within(membersSheet).getByText("EMP-001")).toBeTruthy();
    expect(within(membersSheet).getByText("IT Department")).toBeTruthy();
  });
});
