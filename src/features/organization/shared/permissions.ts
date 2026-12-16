/**
 * Permission codes enforced by the Organization and Identity endpoints.
 *
 * The frontend only uses these codes to hide unavailable pages and actions.
 * The backend authorization policies remain the source of truth.
 */
export const ORGANIZATION_PERMISSIONS = {
  usersRead: "identity.users.manage",
  usersManage: "identity.users.manage",
  userRolesManage: "identity.users.roles.manage",
  rolesManage: "identity.roles.manage",
  permissionsManage: "identity.permissions.manage",
  employeesRead: "employees.read",
  employeesManage: "employees.manage",
  departmentsRead: "departments.read",
  departmentsCreate: "departments.create",
  departmentsUpdate: "departments.update",
  departmentsProcessingManage: "departments.processing.manage",
  groupsRead: "groups.read",
  groupsManage: "groups.manage",
  positionsRead: "positions.read",
  positionsManage: "positions.manage",
} as const;
