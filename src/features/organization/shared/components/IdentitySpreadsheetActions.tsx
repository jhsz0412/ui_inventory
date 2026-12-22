import type { ComponentProps } from "react";
import SpreadsheetActions from "@/components/SpreadsheetActions";
import {
  downloadIdentityTemplate,
  exportIdentityWorkbook,
  importIdentityWorkbook,
  type IdentityExportStatus,
  type IdentitySpreadsheetResource,
} from "@/features/organization/shared/api/identity-spreadsheet-api";

type IdentitySpreadsheetActionsProps = Pick<
  ComponentProps<typeof SpreadsheetActions>, "onAdd" | "onRefresh" | "isRefreshing" | "onSuccess"
> & {
  resource: IdentitySpreadsheetResource;
  search: string;
  status?: IdentityExportStatus;
  canManage: boolean;
};

const instructions: Record<IdentitySpreadsheetResource, string> = {
  users: "Update an existing account’s username, email, or status by Employee Number. Use Add for new accounts.",
  roles: "Match roles by Role Name. Create new roles or edit descriptions. Manage assignments from the role’s existing actions.",
  permissions: "Match permissions by Permission Code. Create new permissions or edit their name and description. Manage assignments from the existing role actions.",
};

export default function IdentitySpreadsheetActions({
  resource, search, status, canManage, ...actions
}: IdentitySpreadsheetActionsProps) {
  return (
    <SpreadsheetActions
      {...actions}
      resourceLabel={resource}
      queryKey={["organization"]}
      exportFile={canManage ? () => exportIdentityWorkbook(resource, search, status) : undefined}
      importFile={canManage ? (file) => importIdentityWorkbook(resource, file) : undefined}
      downloadTemplate={() => downloadIdentityTemplate(resource)}
      instructions={instructions[resource]}
      fileHint={resource === "users" ? "Leave Status blank to keep the account’s current status." : undefined}
    />
  );
}
