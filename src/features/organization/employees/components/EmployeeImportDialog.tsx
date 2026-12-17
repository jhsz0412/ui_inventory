import { useState, type ChangeEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  CircleAlert,
  Download,
  FileSpreadsheet,
  LoaderCircle,
  Upload,
} from "lucide-react";

import {
  downloadEmployeeImportTemplate,
  exportEmployees,
  importEmployees,
  type EmployeeExportFilters,
  type EmployeeImportResult,
  type EmployeeImportRowError,
} from "@/features/organization/employees/api/employee-import-export-api";
import { employeesQueryKey } from "@/features/organization/employees/hooks/use-employees";
import { saveBlobAsFile } from "@/features/organization/employees/utils/download-file";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type EmployeeImportDialogProps = {
  exportFilters?: EmployeeExportFilters;
  onClose: () => void;
  onSuccess: (result: EmployeeImportResult) => void;
};

function parseRowErrors(details: unknown): EmployeeImportRowError[] {
  if (!details || typeof details !== "object") return [];

  const candidate = (details as { errors?: unknown }).errors;

  if (!Array.isArray(candidate)) return [];

  return candidate.flatMap((item) => {
    if (!item || typeof item !== "object") return [];

    const record = item as Record<string, unknown>;

    if (
      typeof record.rowNumber !== "number" ||
      typeof record.column !== "string" ||
      typeof record.message !== "string"
    ) {
      return [];
    }

    return [
      {
        rowNumber: record.rowNumber,
        column: record.column,
        message: record.message,
      },
    ];
  });
}

function getActionErrorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

export default function EmployeeImportDialog({
  exportFilters,
  onClose,
  onSuccess,
}: EmployeeImportDialogProps) {
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [rowErrors, setRowErrors] = useState<EmployeeImportRowError[]>([]);
  const [formError, setFormError] = useState("");

  const templateMutation = useMutation({
    mutationFn: downloadEmployeeImportTemplate,
    onSuccess: ({ blob, fileName }) => {
      saveBlobAsFile(blob, fileName ?? "employee-import-template.xlsx");
    },
    onError: (error) => {
      setFormError(
        getActionErrorMessage(
          error,
          "Unable to download the import template. Please try again.",
        ),
      );
    },
  });

  const exportMutation = useMutation({
    mutationFn: () => exportEmployees(exportFilters),
    onSuccess: ({ blob, fileName }) => {
      saveBlobAsFile(
        blob,
        fileName ??
          `employees-${new Date().toISOString().slice(0, 10)}.xlsx`,
      );
    },
    onError: (error) => {
      setFormError(
        getActionErrorMessage(
          error,
          "Unable to export employees. Please try again.",
        ),
      );
    },
  });

  const importMutation = useMutation({
    mutationFn: importEmployees,
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({
        queryKey: employeesQueryKey,
      });

      onSuccess(result);
    },
    onError: (error) => {
      setFormError(
        getActionErrorMessage(
          error,
          "Unable to import employees. Please try again.",
        ),
      );
      setRowErrors(
        error instanceof ApiError ? parseRowErrors(error.details) : [],
      );
    },
  });

  function resetFeedback() {
    setFormError("");
    setRowErrors([]);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;

    setSelectedFile(file);
    resetFeedback();
  }

  function handleDownloadTemplate() {
    resetFeedback();
    templateMutation.mutate();
  }

  function handleExportCurrent() {
    resetFeedback();
    exportMutation.mutate();
  }

  function handleImport() {
    if (!selectedFile) {
      setFormError("Please choose an .xlsx file to import.");
      setRowErrors([]);
      return;
    }

    if (!selectedFile.name.toLowerCase().endsWith(".xlsx")) {
      setFormError("Only .xlsx files are supported.");
      setRowErrors([]);
      return;
    }

    resetFeedback();
    importMutation.mutate(selectedFile);
  }

  const isImporting = importMutation.isPending;

  return (
    <Dialog
      open
      disablePointerDismissal={isImporting}
      onOpenChange={(open) => {
        if (!open && !isImporting) {
          onClose();
        }
      }}
    >
      <DialogContent showCloseButton={!isImporting}>
        <DialogHeader>
          <DialogTitle>Import employees</DialogTitle>
          <DialogDescription>
            Upload an Excel (.xlsx) file that uses the same columns as the
            employee export. Existing employees are matched by employee number
            and updated; new employee numbers are created. No employees are
            saved if any row has an error.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm">
            <p className="font-medium">1. Prepare the file</p>
            <p className="mt-1 text-muted-foreground">
              Download the template or export the current employees, then edit
              the sheet. Department and position codes must already exist and
              be active.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleDownloadTemplate}
                disabled={templateMutation.isPending || isImporting}
                className="h-9 px-3"
              >
                <FileSpreadsheet className="size-4" aria-hidden="true" />
                {templateMutation.isPending
                  ? "Downloading..."
                  : "Download template"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleExportCurrent}
                disabled={exportMutation.isPending || isImporting}
                className="h-9 px-3"
              >
                <Download className="size-4" aria-hidden="true" />
                {exportMutation.isPending
                  ? "Exporting..."
                  : "Export current employees"}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="employee-import-file">
              2. Upload the filled sheet
            </Label>
            <Input
              id="employee-import-file"
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={handleFileChange}
              disabled={isImporting}
            />
            {selectedFile && (
              <p className="text-xs text-muted-foreground">
                Selected: {selectedFile.name}
              </p>
            )}
          </div>

          {formError && (
            <div
              role="alert"
              className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              <CircleAlert
                className="mt-0.5 size-4 shrink-0"
                aria-hidden="true"
              />
              <span>{formError}</span>
            </div>
          )}

          {rowErrors.length > 0 && (
            <div className="max-h-56 overflow-y-auto rounded-lg border border-destructive/30">
              <table className="w-full text-left text-sm">
                <thead className="bg-destructive/10 text-xs uppercase tracking-wide text-destructive">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Row
                    </th>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Column
                    </th>
                    <th scope="col" className="px-3 py-2 font-medium">
                      Error
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rowErrors.map((error, index) => (
                    <tr key={`${error.rowNumber}-${error.column}-${index}`}>
                      <td className="whitespace-nowrap px-3 py-2 font-medium">
                        {error.rowNumber}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2">
                        {error.column}
                      </td>
                      <td className="px-3 py-2">{error.message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isImporting}
            className="h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleImport}
            disabled={isImporting || !selectedFile}
            className="h-10 px-4"
          >
            {isImporting ? (
              <>
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
                Importing...
              </>
            ) : (
              <>
                <Upload className="size-4" aria-hidden="true" />
                Import employees
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
