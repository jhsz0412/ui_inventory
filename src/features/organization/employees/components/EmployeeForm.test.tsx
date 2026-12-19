import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import EmployeeForm from "@/features/organization/employees/components/EmployeeForm";
import type { Employee } from "@/features/organization/employees/types/employee";
import { EMPLOYEE_IMAGE_MAX_BYTES } from "@/features/organization/employees/utils/employee-image";

const employeeApiMocks = vi.hoisted(() => ({
  createEmployee: vi.fn(),
  updateEmployee: vi.fn(),
}));

const DEPARTMENT_ID = "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d";

const queryMocks = vi.hoisted(() => ({
  department: {
    id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
    code: "IT",
    name: "Information Technology",
    isActive: true,
  },
  refetch: vi.fn(),
}));

vi.mock("@/features/organization/employees/api/employee-api", () => employeeApiMocks);

vi.mock(
  "@/features/organization/employees/components/EmployeeImage",
  () => ({
    default: () => null,
  }),
);

vi.mock(
  "@/features/organization/departments/hooks/use-departments",
  () => ({
    useDepartments: () => ({
      data: [queryMocks.department],
      isPending: false,
      isError: false,
      refetch: queryMocks.refetch,
    }),
  }),
);

vi.mock("@/features/organization/positions/hooks/use-positions", () => ({
  usePositions: () => ({
    data: [],
    isPending: false,
    isError: false,
    refetch: queryMocks.refetch,
  }),
}));

const employeeFixture: Employee = {
  id: "employee-1",
  employeeNumber: "EMP-001",
  firstName: "Ada",
  lastName: "Lovelace",
  middleName: null,
  workEmail: null,
  contactNumber: null,
  departmentId: DEPARTMENT_ID,
  positionId: null,
  isActive: true,
  createdAtUtc: "2026-01-01T00:00:00Z",
  hasProfilePicture: false,
  profilePictureUpdatedAtUtc: null,
  hasSignatureImage: false,
  signatureImageUpdatedAtUtc: null,
};

function renderForm(employee?: Employee) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });
  const onSuccess = vi.fn();
  const onCancel = vi.fn();

  render(
    <QueryClientProvider client={queryClient}>
      <EmployeeForm
        employee={employee}
        onSuccess={onSuccess}
        onCancel={onCancel}
      />
    </QueryClientProvider>,
  );

  return { onSuccess, onCancel };
}

function fillRequiredFields() {
  fireEvent.change(screen.getByLabelText(/Employee number/i), {
    target: { value: "EMP-001" },
  });
  fireEvent.change(screen.getByLabelText(/First name/i), {
    target: { value: "Ada" },
  });
  fireEvent.change(screen.getByLabelText(/Last name/i), {
    target: { value: "Lovelace" },
  });
  fireEvent.change(screen.getByLabelText(/Department/i), {
    target: { value: DEPARTMENT_ID },
  });
}

beforeEach(() => {
  employeeApiMocks.createEmployee.mockReset();
  employeeApiMocks.updateEmployee.mockReset();
  employeeApiMocks.createEmployee.mockResolvedValue(employeeFixture);
  employeeApiMocks.updateEmployee.mockResolvedValue(employeeFixture);
  queryMocks.refetch.mockReset();
  vi.stubGlobal("URL", {
    ...URL,
    createObjectURL: vi.fn(() => "blob:preview"),
    revokeObjectURL: vi.fn(),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("EmployeeForm images", () => {
  it("creates an employee without images because both fields are optional", async () => {
    const { onSuccess } = renderForm();

    fillRequiredFields();
    fireEvent.click(
      screen.getByRole("button", { name: /create employee/i }),
    );

    await waitFor(() => {
      expect(employeeApiMocks.createEmployee).toHaveBeenCalledTimes(1);
    });
    expect(employeeApiMocks.createEmployee.mock.calls[0]?.[1]).toEqual({
      profilePicture: null,
      signatureImage: null,
    });
    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalled();
    });
  });

  it("submits selected profile and signature images", async () => {
    renderForm();

    fillRequiredFields();

    const profilePicture = new File(["png"], "profile.png", {
      type: "image/png",
    });
    const signatureImage = new File(["webp"], "signature.webp", {
      type: "image/webp",
    });

    fireEvent.change(screen.getByLabelText(/Profile picture/i), {
      target: { files: [profilePicture] },
    });
    fireEvent.change(screen.getByLabelText(/Signature/i), {
      target: { files: [signatureImage] },
    });

    fireEvent.click(
      screen.getByRole("button", { name: /create employee/i }),
    );

    await waitFor(() => {
      expect(employeeApiMocks.createEmployee).toHaveBeenCalledTimes(1);
    });
    expect(employeeApiMocks.createEmployee.mock.calls[0]?.[1]).toEqual({
      profilePicture,
      signatureImage,
    });
  });

  it("rejects non-image files on the client", async () => {
    renderForm();
    fillRequiredFields();

    const unsupportedFile = new File(["text"], "profile.txt", {
      type: "text/plain",
    });

    fireEvent.change(screen.getByLabelText(/Profile picture/i), {
      target: { files: [unsupportedFile] },
    });

    expect(
      await screen.findByText(
        "Profile picture must be a JPEG, PNG, or WebP image.",
      ),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: /create employee/i }),
    );

    await waitFor(() => {
      expect(employeeApiMocks.createEmployee).toHaveBeenCalledTimes(1);
    });
    expect(employeeApiMocks.createEmployee.mock.calls[0]?.[1]).toEqual({
      profilePicture: null,
      signatureImage: null,
    });
  });

  it("rejects oversized images on the client", async () => {
    renderForm();
    fillRequiredFields();

    const oversizedFile = new File(["png"], "large.png", {
      type: "image/png",
    });
    Object.defineProperty(oversizedFile, "size", {
      value: EMPLOYEE_IMAGE_MAX_BYTES + 1,
    });

    fireEvent.change(screen.getByLabelText(/Profile picture/i), {
      target: { files: [oversizedFile] },
    });

    expect(
      await screen.findByText("Profile picture must not exceed 2 MB."),
    ).toBeTruthy();
  });

  it("sends remove flags when removing existing images during edit", async () => {
    renderForm({
      ...employeeFixture,
      hasProfilePicture: true,
      profilePictureUpdatedAtUtc: "2026-01-01T00:00:00Z",
      hasSignatureImage: true,
      signatureImageUpdatedAtUtc: "2026-01-01T00:00:00Z",
    });

    const removeButtons = screen.getAllByRole("button", {
      name: /remove/i,
    });
    expect(removeButtons.length).toBe(2);
    fireEvent.click(removeButtons[0]!);

    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    await waitFor(() => {
      expect(employeeApiMocks.updateEmployee).toHaveBeenCalledTimes(1);
    });
    expect(employeeApiMocks.updateEmployee.mock.calls[0]?.[2]).toEqual({
      profilePicture: null,
      signatureImage: null,
      removeProfilePicture: true,
      removeSignatureImage: false,
    });
  });
});
