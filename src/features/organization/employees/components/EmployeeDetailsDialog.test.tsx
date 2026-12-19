import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import EmployeeDetailsDialog from "@/features/organization/employees/components/EmployeeDetailsDialog";
import type { Employee } from "@/features/organization/employees/types/employee";

const mocks = vi.hoisted(() => ({
  employee: {
    id: "employee-1",
    employeeNumber: "EMP-001",
    firstName: "Ada",
    lastName: "Lovelace",
    middleName: null,
    workEmail: "ada@example.com",
    contactNumber: null,
    departmentId: "dept-1",
    positionId: null,
    isActive: true,
    createdAtUtc: "2026-01-01T00:00:00Z",
    hasProfilePicture: true,
    profilePictureUpdatedAtUtc: "2026-01-01T00:00:00Z",
    hasSignatureImage: true,
    signatureImageUpdatedAtUtc: "2026-01-01T00:00:00Z",
  } as Employee,
}));

vi.mock(
  "@/features/organization/employees/hooks/use-employees",
  () => ({
    useEmployee: () => ({
      data: mocks.employee,
      isPending: false,
      isError: false,
      refetch: vi.fn(),
    }),
  }),
);

vi.mock(
  "@/features/organization/departments/hooks/use-departments",
  () => ({
    useDepartments: () => ({
      data: [
        {
          id: "dept-1",
          code: "IT",
          name: "Information Technology",
          isActive: true,
        },
      ],
      isPending: false,
      isError: false,
    }),
  }),
);

vi.mock("@/features/organization/positions/hooks/use-positions", () => ({
  usePositions: () => ({
    data: [],
    isPending: false,
    isError: false,
  }),
}));

vi.mock(
  "@/features/organization/employees/components/EmployeeImage",
  () => ({
    default: ({ alt }: { alt: string }) => <span role="img" aria-label={alt} />,
  }),
);

function renderDialog(employee: Employee = mocks.employee) {
  if (employee !== mocks.employee) {
    mocks.employee = employee;
  }

  return render(
    <EmployeeDetailsDialog
      employeeId="employee-1"
      onClose={vi.fn()}
      onEdit={vi.fn()}
      onStatusChange={vi.fn()}
    />,
  );
}

beforeEach(() => {
  mocks.employee = {
    ...mocks.employee,
    hasProfilePicture: true,
    hasSignatureImage: true,
  };
});

describe("EmployeeDetailsDialog images", () => {
  it("shows the profile picture and signature image when present", () => {
    renderDialog();

    expect(
      screen.getByRole("img", {
        name: "Ada Lovelace profile picture",
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("img", {
        name: "Ada Lovelace signature",
      }),
    ).toBeTruthy();
  });

  it("shows fallbacks when images are not on file", () => {
    renderDialog({
      ...mocks.employee,
      hasProfilePicture: false,
      hasSignatureImage: false,
      profilePictureUpdatedAtUtc: null,
      signatureImageUpdatedAtUtc: null,
    });

    expect(
      screen.queryByRole("img", {
        name: "Ada Lovelace profile picture",
      }),
    ).toBeNull();
    expect(screen.getByText("AL")).toBeTruthy();
    expect(screen.getByText("No signature image on file.")).toBeTruthy();
  });
});
