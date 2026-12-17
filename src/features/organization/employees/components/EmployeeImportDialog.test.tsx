import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import EmployeeImportDialog from "@/features/organization/employees/components/EmployeeImportDialog";
import { ApiError } from "@/services/api-error";
import type { EmployeeImportResult } from "@/features/organization/employees/api/employee-import-export-api";

const apiMocks = vi.hoisted(() => ({
  downloadEmployeeImportTemplate: vi.fn(),
  exportEmployees: vi.fn(),
  importEmployees: vi.fn(),
}));

vi.mock(
  "@/features/organization/employees/api/employee-import-export-api",
  () => apiMocks,
);

function renderDialog(onSuccess = vi.fn(), onClose = vi.fn()) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false },
    },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <EmployeeImportDialog onClose={onClose} onSuccess={onSuccess} />
    </QueryClientProvider>,
  );

  return { onSuccess, onClose };
}

function selectFile(name = "employees.xlsx") {
  const file = new File(["xlsx"], name, {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });

  const input = screen.getByLabelText("2. Upload the filled sheet");
  fireEvent.change(input, { target: { files: [file] } });

  return file;
}

beforeEach(() => {
  apiMocks.downloadEmployeeImportTemplate.mockReset();
  apiMocks.exportEmployees.mockReset();
  apiMocks.importEmployees.mockReset();
});

describe("EmployeeImportDialog", () => {
  it("imports the selected workbook and reports the result", async () => {
    const result: EmployeeImportResult = {
      totalRows: 2,
      created: 1,
      updated: 1,
      unchanged: 0,
      errors: [],
    };
    apiMocks.importEmployees.mockResolvedValue(result);
    const { onSuccess } = renderDialog();

    const file = selectFile();
    fireEvent.click(
      screen.getByRole("button", { name: /import employees/i }),
    );

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith(result);
    });
    expect(apiMocks.importEmployees.mock.calls[0]?.[0]).toBe(file);
  });

  it("shows row validation errors without closing", async () => {
    apiMocks.importEmployees.mockRejectedValue(
      new ApiError(
        "The import file contains validation errors. No employees were imported.",
        422,
        {
          message:
            "The import file contains validation errors. No employees were imported.",
          errors: [
            {
              rowNumber: 3,
              column: "Department Code",
              message: "Department code 'NOPE' does not exist.",
            },
          ],
        },
      ),
    );
    const { onSuccess } = renderDialog();

    selectFile();
    fireEvent.click(
      screen.getByRole("button", { name: /import employees/i }),
    );

    expect(
      await screen.findByText("Department code 'NOPE' does not exist."),
    ).toBeTruthy();
    expect(screen.getByText("Department Code")).toBeTruthy();
    expect(
      screen.getByText(
        "The import file contains validation errors. No employees were imported.",
      ),
    ).toBeTruthy();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("rejects non-xlsx files before calling the API", async () => {
    renderDialog();

    selectFile("employees.csv");
    fireEvent.click(
      screen.getByRole("button", { name: /import employees/i }),
    );

    expect(
      await screen.findByText("Only .xlsx files are supported."),
    ).toBeTruthy();
    expect(apiMocks.importEmployees).not.toHaveBeenCalled();
  });

  it("downloads the import template", async () => {
    const blob = new Blob(["xlsx"]);
    const createObjectUrl = vi.fn(() => "blob:template");
    const revokeObjectUrl = vi.fn();
    vi.stubGlobal("URL", {
      ...URL,
      createObjectURL: createObjectUrl,
      revokeObjectURL: revokeObjectUrl,
    });
    apiMocks.downloadEmployeeImportTemplate.mockResolvedValue({
      blob,
      fileName: "employee-import-template.xlsx",
    });

    renderDialog();
    fireEvent.click(
      screen.getByRole("button", { name: /download template/i }),
    );

    await waitFor(() => {
      expect(createObjectUrl).toHaveBeenCalledWith(blob);
    });

    vi.unstubAllGlobals();
  });
});
