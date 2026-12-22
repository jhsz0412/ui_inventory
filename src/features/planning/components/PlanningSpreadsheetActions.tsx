import type { ComponentProps } from "react";

import SpreadsheetActions from "@/components/SpreadsheetActions";
import {
  downloadPlanningImportTemplate,
  importPlanningWorkbook,
  type PlanningSpreadsheetResource,
} from "@/features/planning/api/planning-spreadsheet-api";

type PlanningSpreadsheetActionsProps = Pick<
  ComponentProps<typeof SpreadsheetActions>,
  "exportFile" | "onAdd" | "onRefresh" | "isRefreshing" | "onSuccess"
> & {
  resource: PlanningSpreadsheetResource;
  canImport: boolean;
};

export default function PlanningSpreadsheetActions({
  resource,
  canImport,
  ...actions
}: PlanningSpreadsheetActionsProps) {
  const isPpmp = resource === "ppmps";
  return (
    <SpreadsheetActions
      {...actions}
      resourceLabel={isPpmp ? "PPMPs" : "fiscal years"}
      queryKey={["planning"]}
      importFile={canImport ? (file) => importPlanningWorkbook(resource, file) : undefined}
      downloadTemplate={() => downloadPlanningImportTemplate(resource)}
      instructions={isPpmp
        ? "Use the PPMPs sheet for plans and PPMP Items for line items. Imports update Draft or Returned for Revision plans in your department. The result counts plans."
        : "Match fiscal years by code. Enter Excel dates or use YYYY-MM-DD. Dates must not overlap with another fiscal year."}
      fileHint={isPpmp
        ? "Use Fiscal Year Code, Department Code, and PPMP Code on both sheets. Match lines by Inventory Item Code. Leave out a line to keep it."
        : "Leave Status blank to keep an existing year’s status or create a new Open year."}
    />
  );
}
