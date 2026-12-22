import { apiDownload, apiRequest } from "@/services/api-client";
import { downloadOrganizationExport } from "@/features/organization/shared/api/organization-export-download";

export type EmployeeImportRowError = {
  rowNumber: number;
  column: string;
  message: string;
};

export type EmployeeImportResult = {
  totalRows: number;
  created: number;
  updated: number;
  unchanged: number;
  errors: EmployeeImportRowError[];
};

export type EmployeeExportFilters = {
  search?: string;
  status?: "active" | "inactive";
  departmentId?: string;
};

export function exportEmployees(filters: EmployeeExportFilters = {}) {
  const params = new URLSearchParams();
  const search = filters.search?.trim();

  if (search) {
    params.set("search", search);
  }

  if (filters.status) {
    params.set("status", filters.status);
  }

  if (filters.departmentId) {
    params.set("departmentId", filters.departmentId);
  }

  const queryString = params.toString();

  return downloadOrganizationExport(
    `/api/employees/export${queryString ? `?${queryString}` : ""}`,
    "employees",
    filters.status,
  );
}

export function downloadEmployeeImportTemplate() {
  return apiDownload("/api/employees/import-template");
}

export function importEmployees(file: File) {
  const formData = new FormData();
  formData.append("file", file);

  return apiRequest<EmployeeImportResult>("/api/employees/import", {
    method: "POST",
    body: formData,
  });
}
