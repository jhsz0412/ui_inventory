import { useId, useState, type FormEvent } from "react";
import { useMutation, useQueryClient, type QueryKey } from "@tanstack/react-query";
import { FileSpreadsheet, Upload } from "lucide-react";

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
import { saveBlobAsFile } from "@/lib/download-file";
import { ApiError } from "@/services/api-error";
import RecordActionsMenu from "@/components/RecordActionsMenu";

type SpreadsheetDownload = { blob: Blob; fileName: string };

type ImportResult = { created: number; updated: number; unchanged: number };

type SpreadsheetActionsProps = {
  resourceLabel: string;
  queryKey: QueryKey;
  exportFile?: () => Promise<SpreadsheetDownload>;
  importFile?: (file: File) => Promise<ImportResult>;
  downloadTemplate: () => Promise<SpreadsheetDownload>;
  instructions: string;
  fileHint?: string;
  onAdd?: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  onSuccess: (message: string) => void;
};

function getRowErrors(details: unknown) {
  if (!details || typeof details !== "object" || !("errors" in details) ||
    !Array.isArray(details.errors)) {
    return [];
  }

  return details.errors.filter((error): error is {
    sheet?: string;
    rowNumber: number;
    column: string;
    message: string;
  } =>
    error != null &&
    (error.sheet === undefined || typeof error.sheet === "string") &&
    typeof error.rowNumber === "number" &&
    typeof error.column === "string" &&
    typeof error.message === "string",
  );
}

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

export default function SpreadsheetActions({
  resourceLabel,
  queryKey,
  exportFile,
  importFile,
  downloadTemplate,
  instructions,
  fileHint,
  onAdd,
  onRefresh,
  isRefreshing,
  onSuccess,
}: SpreadsheetActionsProps) {
  const [importOpen, setImportOpen] = useState(false);
  const exportMutation = useMutation({
    mutationFn: exportFile,
    onSuccess: ({ blob, fileName }) => {
      saveBlobAsFile(blob, fileName);
    },
  });

  return (
    <>
      <RecordActionsMenu
        onAdd={onAdd}
        onImport={importFile ? () => setImportOpen(true) : undefined}
        onExport={exportFile ? () => exportMutation.mutate() : undefined}
        onRefresh={onRefresh}
        isExporting={exportMutation.isPending}
        isRefreshing={isRefreshing}
      />
      {exportMutation.isError && (
        <p role="alert" className="basis-full text-sm text-destructive">
          {errorMessage(exportMutation.error, `Unable to export ${resourceLabel}.`)}
        </p>
      )}
      {importFile && importOpen && (
        <SpreadsheetImportDialog
          resourceLabel={resourceLabel}
          importFile={importFile}
          downloadTemplate={downloadTemplate}
          instructions={instructions}
          fileHint={fileHint}
          queryKey={queryKey}
          onClose={() => setImportOpen(false)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}

function SpreadsheetImportDialog({
  resourceLabel,
  queryKey,
  importFile,
  downloadTemplate,
  instructions,
  fileHint,
  onClose,
  onSuccess,
}: Pick<SpreadsheetActionsProps, "resourceLabel" | "queryKey" | "downloadTemplate" | "instructions" | "fileHint" | "onSuccess"> & {
  importFile: NonNullable<SpreadsheetActionsProps["importFile"]>;
  onClose: () => void;
}) {
  const fileId = useId();
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const templateMutation = useMutation({
    mutationFn: downloadTemplate,
    onSuccess: ({ blob, fileName }) => {
      saveBlobAsFile(blob, fileName);
    },
  });
  const importMutation = useMutation({
    mutationFn: importFile,
    onSuccess: async ({ created, updated, unchanged }) => {
      await queryClient.invalidateQueries({ queryKey });
      onSuccess(`Import complete. ${created} created, ${updated} updated, ${unchanged} unchanged.`);
      onClose();
    },
  });
  const isImporting = importMutation.isPending;
  const importError = importMutation.error;
  const rowErrors = importError instanceof ApiError
    ? getRowErrors(importError.details)
    : [];
  const showSheet = rowErrors.some((error) => error.sheet);
  const feedback = fileError ||
    (importError && errorMessage(importError, `Unable to import ${resourceLabel}.`)) ||
    (templateMutation.error &&
      errorMessage(templateMutation.error, "Unable to download the import template."));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !file.name.toLowerCase().endsWith(".xlsx")) {
      setFileError("Choose an .xlsx file to import.");
      return;
    }

    templateMutation.reset();
    importMutation.mutate(file);
  }

  return (
    <Dialog
      open
      disablePointerDismissal={isImporting}
      onOpenChange={(open) => {
        if (!open && !isImporting) onClose();
      }}
    >
      <DialogContent showCloseButton={!isImporting}>
        <DialogHeader>
          <DialogTitle>Import {resourceLabel}</DialogTitle>
          <DialogDescription>{instructions}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => templateMutation.mutate()}
            disabled={templateMutation.isPending || isImporting}
          >
            <FileSpreadsheet className="size-4" aria-hidden="true" />
            {templateMutation.isPending ? "Downloading..." : "Download template"}
          </Button>

          <div className="space-y-2">
            <Label htmlFor={fileId}>Excel file (.xlsx)</Label>
            <Input
              id={fileId}
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              disabled={isImporting}
              onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setFileError("");
                importMutation.reset();
              }}
            />
            {fileHint && <p className="text-xs text-muted-foreground">{fileHint}</p>}
          </div>

          {feedback && (
            <p role="alert" className="rounded-md border border-destructive/30 p-3 text-sm text-destructive">
              {feedback}
            </p>
          )}
          {rowErrors.length > 0 && (
            <div className="max-h-48 overflow-auto rounded-md border border-destructive/30">
              <table className="w-full text-left text-sm">
                <thead className="bg-destructive/10">
                  <tr>
                    {showSheet && <th scope="col" className="p-2">Sheet</th>}
                    <th scope="col" className="p-2">Row</th>
                    <th scope="col" className="p-2">Column</th>
                    <th scope="col" className="p-2">Error</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rowErrors.map(({ sheet, rowNumber, column, message }) => (
                    <tr key={`${sheet ?? ""}-${rowNumber}-${column}`}>
                      {showSheet && <td className="p-2">{sheet}</td>}
                      <td className="p-2">{rowNumber}</td>
                      <td className="p-2">{column}</td>
                      <td className="p-2">{message}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isImporting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isImporting || !file}>
              <Upload className="size-4" aria-hidden="true" />
              {isImporting ? "Importing..." : `Import ${resourceLabel}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
