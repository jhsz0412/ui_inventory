import { apiDownload, apiRequest } from "@/services/api-client";
import { downloadSpreadsheetExport } from "@/services/spreadsheet-download";

export type IdentitySpreadsheetResource = "users" | "roles" | "permissions";
export type IdentityExportStatus = "all" | "active" | "inactive";

export function exportIdentityWorkbook(
  resource: IdentitySpreadsheetResource,
  search: string,
  status: IdentityExportStatus = "all",
) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (status !== "all") params.set("status", status);
  const query = params.toString();
  return downloadSpreadsheetExport(
    `/api/identity/${resource}/export${query ? `?${query}` : ""}`, resource, status,
  );
}

export async function downloadIdentityTemplate(resource: IdentitySpreadsheetResource) {
  const result = await apiDownload(`/api/identity/${resource}/import-template`);
  return { ...result, fileName: result.fileName ?? `${resource}-import-template.xlsx` };
}

export function importIdentityWorkbook(resource: IdentitySpreadsheetResource, file: File) {
  const body = new FormData();
  body.append("file", file);
  return apiRequest<{ created: number; updated: number; unchanged: number }>(
    `/api/identity/${resource}/import`, { method: "POST", body },
  );
}
