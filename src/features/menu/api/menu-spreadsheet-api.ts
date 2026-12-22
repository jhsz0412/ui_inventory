import { apiDownload, apiRequest } from "@/services/api-client";
import { downloadSpreadsheetExport } from "@/services/spreadsheet-download";

export function exportMenuWorkbook(search: string, status: "all" | "active" | "inactive") {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (status !== "all") params.set("status", status);
  const query = params.toString();

  return downloadSpreadsheetExport(
    `/api/menu-items/export${query ? `?${query}` : ""}`, "menu-items", status,
  );
}

export async function downloadMenuTemplate() {
  const result = await apiDownload("/api/menu-items/import-template");
  return { ...result, fileName: result.fileName ?? "menu-items-import-template.xlsx" };
}

export function importMenuWorkbook(file: File) {
  const body = new FormData();
  body.append("file", file);
  return apiRequest<{ created: number; updated: number; unchanged: number }>(
    "/api/menu-items/import", { method: "POST", body },
  );
}
