import { buildFilterQuery, type PpmpFilter } from "@/features/planning/api/ppmp-api";
import type { PpmpStatus } from "@/features/planning/types/ppmp";
import { apiDownload, apiRequest } from "@/services/api-client";
import { downloadSpreadsheetExport } from "@/services/spreadsheet-download";

export type PlanningSpreadsheetResource = "fiscal-years" | "ppmps";

type PlanningImportResult = {
  totalRows: number;
  created: number;
  updated: number;
  unchanged: number;
};

export function exportFiscalYears(search: string, status: "all" | "open" | "closed") {
  const query = new URLSearchParams();
  if (search.trim()) query.set("search", search.trim());
  if (status !== "all") query.set("status", status);
  const filters = query.toString();

  return downloadSpreadsheetExport(
    `/api/planning/fiscal-years/export${filters ? `?${filters}` : ""}`,
    "fiscal-years",
    status,
  );
}

function fileStatus(status?: PpmpStatus) {
  if (status === "ReturnedForRevision") return "returned-for-revision";
  return status?.toLowerCase() ?? "all";
}

export function exportPpmps(filter: PpmpFilter) {
  return downloadSpreadsheetExport(
    `/api/planning/ppmps/export${buildFilterQuery(filter)}`,
    "ppmps",
    fileStatus(filter.status),
  );
}

export function exportPpmp(id: string, status: PpmpStatus) {
  return downloadSpreadsheetExport(
    `/api/planning/ppmps/${encodeURIComponent(id)}/export`,
    "ppmps",
    fileStatus(status),
  );
}

export async function downloadPlanningImportTemplate(resource: PlanningSpreadsheetResource) {
  const result = await apiDownload(`/api/planning/${resource}/import-template`);
  return { ...result, fileName: result.fileName ?? `${resource}-import-template.xlsx` };
}

export function importPlanningWorkbook(resource: PlanningSpreadsheetResource, file: File) {
  const body = new FormData();
  body.append("file", file);
  return apiRequest<PlanningImportResult>(`/api/planning/${resource}/import`, {
    method: "POST",
    body,
  });
}
