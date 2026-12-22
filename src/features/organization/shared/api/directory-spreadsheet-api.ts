import { apiDownload, apiRequest } from "@/services/api-client";
import { downloadOrganizationExport } from "@/features/organization/shared/api/organization-export-download";

export type DirectoryResource = "groups" | "departments" | "positions";

export type DirectoryExportFilters = {
  search: string;
  status: "all" | "active" | "inactive";
};

export type DirectoryImportResult = {
  totalRows: number;
  created: number;
  updated: number;
  unchanged: number;
};

export type DirectoryImportRowError = {
  rowNumber: number;
  column: string;
  message: string;
};

export function exportDirectory(
  resource: DirectoryResource,
  filters: DirectoryExportFilters,
) {
  const params = new URLSearchParams();
  const search = filters.search.trim();
  if (search) params.set("search", search);
  if (filters.status !== "all") params.set("status", filters.status);
  const query = params.toString();

  return downloadOrganizationExport(
    `/api/${resource}/export${query ? `?${query}` : ""}`,
    resource,
    filters.status,
  );
}

export function downloadDirectoryTemplate(resource: DirectoryResource) {
  return apiDownload(`/api/${resource}/import-template`);
}

export function importDirectory(resource: DirectoryResource, file: File) {
  const body = new FormData();
  body.append("file", file);

  return apiRequest<DirectoryImportResult>(`/api/${resource}/import`, {
    method: "POST",
    body,
  });
}

export function getDirectoryRowErrors(details: unknown): DirectoryImportRowError[] {
  if (!details || typeof details !== "object" || !("errors" in details) ||
    !Array.isArray(details.errors)) {
    return [];
  }

  return details.errors.filter((error): error is DirectoryImportRowError =>
    error != null &&
    typeof error.rowNumber === "number" &&
    typeof error.column === "string" &&
    typeof error.message === "string",
  );
}
