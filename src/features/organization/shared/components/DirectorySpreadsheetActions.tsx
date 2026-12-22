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
import { saveBlobAsFile } from "@/features/organization/employees/utils/download-file";
import {
  downloadDirectoryTemplate,
  exportDirectory,
  getDirectoryRowErrors,
  importDirectory,
  type DirectoryExportFilters,
  type DirectoryResource,
} from "@/features/organization/shared/api/directory-spreadsheet-api";
import { ApiError } from "@/services/api-error";
import OrganizationActionsMenu from "@/features/organization/shared/components/OrganizationActionsMenu";

type DirectorySpreadsheetActionsProps = {
  resource: DirectoryResource;
  queryKey: QueryKey;
  filters: DirectoryExportFilters;
  canExport: boolean;
  canImport: boolean;
  onAdd?: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  onSuccess: (message: string) => void;
};

function errorMessage(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

export default function DirectorySpreadsheetActions({
  resource,
  queryKey,
  filters,
  canExport,
  canImport,
  onAdd,
  onRefresh,
  isRefreshing,
  onSuccess,
}: DirectorySpreadsheetActionsProps) {
  const [importOpen, setImportOpen] = useState(false);
  const exportMutation = useMutation({
    mutationFn: () => exportDirectory(resource, filters),
    onSuccess: ({ blob, fileName }) => {
      saveBlobAsFile(blob, fileName);
    },
  });

  return (
    <>
      <OrganizationActionsMenu
        onAdd={onAdd}
        onImport={canImport ? () => setImportOpen(true) : undefined}
        onExport={canExport ? () => exportMutation.mutate() : undefined}
        onRefresh={onRefresh}
        isExporting={exportMutation.isPending}
        isRefreshing={isRefreshing}
      />
      {exportMutation.isError && (
        <p role="alert" className="basis-full text-sm text-destructive">
          {errorMessage(exportMutation.error, `Unable to export ${resource}.`)}
        </p>
      )}
      {canImport && importOpen && (
        <DirectoryImportDialog
          resource={resource}
          queryKey={queryKey}
          onClose={() => setImportOpen(false)}
          onSuccess={onSuccess}
        />
      )}
    </>
  );
}

function DirectoryImportDialog({
  resource,
  queryKey,
  onClose,
  onSuccess,
}: Pick<DirectorySpreadsheetActionsProps, "resource" | "queryKey" | "onSuccess"> & {
  onClose: () => void;
}) {
  const fileId = useId();
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const templateMutation = useMutation({
    mutationFn: () => downloadDirectoryTemplate(resource),
    onSuccess: ({ blob, fileName }) => {
      saveBlobAsFile(blob, fileName ?? `${resource}-import-template.xlsx`);
    },
  });
  const importMutation = useMutation({
    mutationFn: (selectedFile: File) => importDirectory(resource, selectedFile),
    onSuccess: async ({ created, updated, unchanged }) => {
      await queryClient.invalidateQueries({ queryKey });
      onSuccess(`Import complete. ${created} created, ${updated} updated, ${unchanged} unchanged.`);
      onClose();
    },
  });
  const isImporting = importMutation.isPending;
  const importError = importMutation.error;
  const rowErrors = importError instanceof ApiError
    ? getDirectoryRowErrors(importError.details)
    : [];
  const feedback = fileError ||
    (importError && errorMessage(importError, `Unable to import ${resource}.`)) ||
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
          <DialogTitle>Import {resource}</DialogTitle>
          <DialogDescription>
            Use the template or a workbook exported from this page. Matching
            codes update existing records and new codes create records. If any
            row has an error, the import saves no changes.
          </DialogDescription>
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
            <p className="text-xs text-muted-foreground">
              Leave Status blank to keep an existing record’s status or create
              an active record.
            </p>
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
                    <th scope="col" className="p-2">Row</th>
                    <th scope="col" className="p-2">Column</th>
                    <th scope="col" className="p-2">Error</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rowErrors.map(({ rowNumber, column, message }) => (
                    <tr key={`${rowNumber}-${column}`}>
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
              {isImporting ? "Importing..." : `Import ${resource}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
