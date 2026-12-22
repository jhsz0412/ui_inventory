import SpreadsheetActions from "@/components/SpreadsheetActions";
import {
  downloadInventorySpreadsheetTemplate,
  exportInventorySpreadsheet,
  importInventorySpreadsheet,
  type InventorySpreadsheetFilters,
  type InventorySpreadsheetResource,
} from "@/features/inventory/api/inventory-spreadsheet-api";

type InventorySpreadsheetActionsProps = {
  resource: InventorySpreadsheetResource;
  filters: InventorySpreadsheetFilters;
  canExport: boolean;
  canImport: boolean;
  onAdd?: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  onSuccess: (message: string) => void;
};

const importHints: Record<InventorySpreadsheetResource, string> = {
  items: "Enter the existing Category Code and Unit Code. Leave Status blank to keep the current status.",
  categories: "Match records by Category Code. Status is read-only.",
  "units-of-measure": "Match records by Unit Code. Status is read-only.",
  warehouses: "Match records by Warehouse Code. Leave Status blank to keep the current status.",
  "storage-locations": "Match records by Warehouse Code and Storage Location Code. Leave Status blank to keep the current status.",
  stock: "Enter one opening row per item with its Item Code, Category Code, Unit Code, Warehouse Code, and Storage Location Code. Use the existing stock actions to change current quantities.",
};

export default function InventorySpreadsheetActions({
  resource,
  filters,
  canExport,
  canImport,
  ...actions
}: InventorySpreadsheetActionsProps) {
  return (
    <SpreadsheetActions
      {...actions}
      resourceLabel={resource === "stock" ? "opening stock" : resource.replaceAll("-", " ")}
      queryKey={["inventory"]}
      exportFile={canExport ? () => exportInventorySpreadsheet(resource, filters) : undefined}
      importFile={canImport ? (file) => importInventorySpreadsheet(resource, file) : undefined}
      downloadTemplate={() => downloadInventorySpreadsheetTemplate(resource)}
      instructions={resource === "stock"
        ? "Use the template or a workbook exported from this page. Matching stock rows are counted as unchanged. If any row has an error, the import saves no changes."
        : "Use the template or a workbook exported from this page. Matching codes update records and new codes create records. If any row has an error, the import saves no changes."}
      fileHint={importHints[resource]}
    />
  );
}
