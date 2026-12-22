import type { QueryKey } from "@tanstack/react-query";

import SpreadsheetActions from "@/components/SpreadsheetActions";
import {
  downloadDirectoryTemplate,
  exportDirectory,
  importDirectory,
  type DirectoryExportFilters,
  type DirectoryResource,
} from "@/features/organization/shared/api/directory-spreadsheet-api";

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

export default function DirectorySpreadsheetActions({
  resource,
  filters,
  canExport,
  canImport,
  ...actions
}: DirectorySpreadsheetActionsProps) {
  return (
    <SpreadsheetActions
      {...actions}
      resourceLabel={resource}
      exportFile={canExport ? () => exportDirectory(resource, filters) : undefined}
      importFile={canImport ? (file) => importDirectory(resource, file) : undefined}
      downloadTemplate={async () => {
        const result = await downloadDirectoryTemplate(resource);
        return { ...result, fileName: result.fileName ?? `${resource}-import-template.xlsx` };
      }}
      instructions="Use the template or a workbook exported from this page. Matching codes update existing records and new codes create records. If any row has an error, the import saves no changes."
      fileHint="Leave Status blank to keep an existing record’s status or create an active record."
    />
  );
}
