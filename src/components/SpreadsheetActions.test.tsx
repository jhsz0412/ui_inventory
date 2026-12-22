import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import SpreadsheetActions from "@/components/SpreadsheetActions";
import { ApiError } from "@/services/api-error";

it("identifies the worksheet for import errors on the same row number", async () => {
  const importFile = vi.fn().mockRejectedValue(new ApiError("Check the workbook.", 422, {
    errors: [
      { sheet: "PPMPs", rowNumber: 2, column: "PPMP Code", message: "Invalid code." },
      { sheet: "PPMP Items", rowNumber: 2, column: "Inventory Item Code", message: "Unknown item." },
    ],
  }));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SpreadsheetActions
        resourceLabel="PPMPs"
        queryKey={["planning"]}
        importFile={importFile}
        downloadTemplate={vi.fn()}
        instructions="Use the two worksheets."
        onRefresh={vi.fn()}
        onSuccess={vi.fn()}
        isRefreshing={false}
      />
    </QueryClientProvider>,
  );

  fireEvent.click(screen.getByRole("button", { name: "Actions" }));
  fireEvent.click(screen.getByRole("menuitem", { name: "Import" }));
  fireEvent.change(screen.getByLabelText("Excel file (.xlsx)"), {
    target: { files: [new File(["workbook"], "ppmps.xlsx")] },
  });
  fireEvent.click(screen.getByRole("button", { name: "Import PPMPs" }));

  const table = await screen.findByRole("table");
  expect(within(table).getByRole("row", { name: /PPMPs 2 PPMP Code Invalid code/ })).toBeTruthy();
  expect(within(table).getByRole("row", { name: /PPMP Items 2 Inventory Item Code Unknown item/ })).toBeTruthy();
});
