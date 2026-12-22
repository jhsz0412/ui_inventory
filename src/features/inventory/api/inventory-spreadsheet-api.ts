import type { InventoryStockStatus } from "@/features/inventory/types/inventory-stock";
import { apiDownload, apiRequest } from "@/services/api-client";
import { downloadSpreadsheetExport } from "@/services/spreadsheet-download";

export type InventorySpreadsheetResource =
  | "items"
  | "categories"
  | "units-of-measure"
  | "warehouses"
  | "storage-locations"
  | "stock";

export type InventorySpreadsheetFilters = {
  search: string;
  status?: "all" | "active" | "inactive" | InventoryStockStatus;
  warehouseCode?: string;
};

type InventoryImportResult = {
  created: number;
  updated: number;
  unchanged: number;
};

export function exportInventorySpreadsheet(
  resource: InventorySpreadsheetResource,
  { search, status = "all", warehouseCode }: InventorySpreadsheetFilters,
) {
  const params = new URLSearchParams();
  if (search.trim()) params.set("search", search.trim());
  if (status !== "all") params.set("status", status);
  if (warehouseCode) params.set("warehouseCode", warehouseCode);
  const query = params.toString();
  const fileFilter = status.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();

  return downloadSpreadsheetExport(
    `/api/inventory/${resource}/export${query ? `?${query}` : ""}`,
    resource,
    fileFilter,
  );
}

export async function downloadInventorySpreadsheetTemplate(resource: InventorySpreadsheetResource) {
  const result = await apiDownload(`/api/inventory/${resource}/import-template`);

  return { ...result, fileName: result.fileName ?? `${resource}-import-template.xlsx` };
}

export function importInventorySpreadsheet(resource: InventorySpreadsheetResource, file: File) {
  const body = new FormData();
  body.append("file", file);

  return apiRequest<InventoryImportResult>(`/api/inventory/${resource}/import`, {
    method: "POST",
    body,
  });
}
