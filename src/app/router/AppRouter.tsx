import { BrowserRouter, Route, Routes } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import PlaceholderPage from "@/components/shared/PlaceholderPage";
import DashboardPage from "@/features/dashboard/pages/DashboardPage";
import LoginPage from "@/features/auth/pages/LoginPage";
import ProtectedRoute from "@/app/router/ProtectedRoute";
import PermissionRoute from "@/app/router/PermissionRoute";
import { ORGANIZATION_PERMISSIONS } from "@/features/organization/shared/permissions";
import { INVENTORY_PERMISSIONS } from "@/features/inventory/permissions";
import { APPROVAL_PERMISSIONS } from "@/features/approvals/permissions";
import InventoryItemsPage from "@/features/inventory/pages/InventoryItemsPage";
import InventoryCategoriesPage from "@/features/inventory/pages/InventoryCategoriesPage";
import UnitsOfMeasurePage from "@/features/inventory/pages/UnitsOfMeasurePage";
import WarehousesPage from "@/features/inventory/pages/WarehousesPage";
import StorageLocationsPage from "@/features/inventory/pages/StorageLocationsPage";
import InventoryStockPage from "@/features/inventory/pages/InventoryStockPage";
import MenuItemsPage from "@/features/menu/pages/MenuItemsPage";
import MenuGroupAssignmentsPage from "@/features/menu/pages/MenuGroupAssignmentsPage";
import { MENU_PERMISSIONS } from "@/features/menu/permissions";
import EmployeesPage from "@/features/organization/employees/pages/EmployeesPage";
import DepartmentsPage from "@/features/organization/departments/pages/DepartmentsPage";
import GroupsPage from "@/features/organization/groups/pages/GroupsPage";
import PositionsPage from "@/features/organization/positions/pages/PositionsPage";
import UsersPage from "@/features/organization/users/pages/UsersPage";
import RolesPage from "@/features/organization/roles/pages/RolesPage";
import PermissionsPage from "@/features/organization/permissions/pages/PermissionsPage";
import FiscalYearsPage from "@/features/planning/pages/FiscalYearsPage";
import PpmpsPage from "@/features/planning/pages/PpmpsPage";
import PpmpDetailsPage from "@/features/planning/pages/PpmpDetailsPage";
import PpmpUtilizationPage from "@/features/planning/pages/PpmpUtilizationPage";
import { PLANNING_PERMISSIONS } from "@/features/planning/shared/permissions";
import RequisitionsPage from "@/features/requisitions/pages/RequisitionsPage";
import RequisitionDetailsPage from "@/features/requisitions/pages/RequisitionDetailsPage";
import { REQUISITION_PERMISSIONS } from "@/features/requisitions/permissions";
import ApprovalWorkflowsPage from "@/features/approvals/pages/ApprovalWorkflowsPage";
import ApprovalInboxPage from "@/features/approvals/pages/ApprovalInboxPage";
import ApprovalDetailsPage from "@/features/approvals/pages/ApprovalDetailsPage";
import DeliveriesPage from "@/features/deliveries/pages/DeliveriesPage";
import { DELIVERY_PERMISSIONS } from "@/features/deliveries/permissions";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route
              element={
                <PermissionRoute
                  permission={ORGANIZATION_PERMISSIONS.employeesRead}
                />
              }
            >
              <Route path="organization/employees" element={<EmployeesPage />} />
            </Route>
            <Route
              element={
                <PermissionRoute
                  permission={ORGANIZATION_PERMISSIONS.departmentsRead}
                />
              }
            >
              <Route
                path="organization/departments"
                element={<DepartmentsPage />}
              />
            </Route>
            <Route
              element={
                <PermissionRoute
                  permission={ORGANIZATION_PERMISSIONS.groupsRead}
                />
              }
            >
              <Route path="organization/groups" element={<GroupsPage />} />
            </Route>
            <Route
              element={
                <PermissionRoute
                  permission={ORGANIZATION_PERMISSIONS.positionsRead}
                />
              }
            >
              <Route path="organization/positions" element={<PositionsPage />} />
            </Route>
            <Route
              element={
                <PermissionRoute
                  permission={ORGANIZATION_PERMISSIONS.usersRead}
                />
              }
            >
              <Route path="organization/users" element={<UsersPage />} />
            </Route>
            <Route
              element={
                <PermissionRoute
                  permission={ORGANIZATION_PERMISSIONS.rolesManage}
                />
              }
            >
              <Route path="organization/roles" element={<RolesPage />} />
            </Route>
            <Route
              element={
                <PermissionRoute
                  permission={ORGANIZATION_PERMISSIONS.permissionsManage}
                />
              }
            >
              <Route
                path="organization/permissions"
                element={<PermissionsPage />}
              />
            </Route>
            <Route
              element={
                <PermissionRoute
                  permission={INVENTORY_PERMISSIONS.itemsRead}
                />
              }
            >
              <Route path="inventory/items" element={<InventoryItemsPage />} />
            </Route>
            <Route
              element={
                <PermissionRoute
                  permission={INVENTORY_PERMISSIONS.unitsRead}
                />
              }
            >
              <Route
                path="inventory/units-of-measure"
                element={<UnitsOfMeasurePage />}
              />
            </Route>
            <Route
              element={
                <PermissionRoute
                  permission={INVENTORY_PERMISSIONS.categoriesRead}
                />
              }
            >
              <Route
                path="inventory/categories"
                element={<InventoryCategoriesPage />}
              />
            </Route>
            <Route
              element={
                <PermissionRoute
                  permission={INVENTORY_PERMISSIONS.warehousesRead}
                />
              }
            >
              <Route
                path="inventory/warehouses"
                element={<WarehousesPage />}
              />
            </Route>
            <Route
              element={
                <PermissionRoute
                  permission={INVENTORY_PERMISSIONS.storageLocationsRead}
                />
              }
            >
              <Route
                path="inventory/storage-locations"
                element={<StorageLocationsPage />}
              />
            </Route>
            <Route
              element={
                <PermissionRoute
                  permission={INVENTORY_PERMISSIONS.stockRead}
                />
              }
            >
              <Route path="inventory/stock" element={<InventoryStockPage />} />
              <Route
                path="inventory/stock-movements"
                element={<PlaceholderPage />}
              />
            </Route>
            <Route
              element={
                <PermissionRoute permission={MENU_PERMISSIONS.read} />
              }
            >
              <Route
                path="settings/menu-groups"
                element={<MenuGroupAssignmentsPage />}
              />
            </Route>

            <Route
              element={
                <PermissionRoute
                  permission={PLANNING_PERMISSIONS.fiscalYearsRead}
                />
              }
            >
              <Route
                path="planning/fiscal-years"
                element={<FiscalYearsPage />}
              />
            </Route>
            <Route
              element={
                <PermissionRoute permission={PLANNING_PERMISSIONS.ppmpRead} />
              }
            >
              <Route path="planning/ppmps" element={<PpmpsPage />} />
              <Route
                path="planning/ppmps/:ppmpId"
                element={<PpmpDetailsPage />}
              />
            </Route>
            <Route
              element={
                <PermissionRoute
                  permission={PLANNING_PERMISSIONS.utilizationRead}
                />
              }
            >
              <Route
                path="planning/ppmps/:ppmpId/utilization"
                element={<PpmpUtilizationPage />}
              />
            </Route>

            <Route
              element={
                <PermissionRoute
                  permission={REQUISITION_PERMISSIONS.read}
                />
              }
            >
              <Route path="requisitions" element={<RequisitionsPage />} />
              <Route
                path="requisitions/:requisitionId"
                element={<RequisitionDetailsPage />}
              />
            </Route>

            <Route
              element={
                <PermissionRoute
                  permission={APPROVAL_PERMISSIONS.workflowsRead}
                />
              }
            >
              <Route
                path="approvals/workflows"
                element={<ApprovalWorkflowsPage />}
              />
            </Route>
            <Route
              element={
                <PermissionRoute
                  permission={APPROVAL_PERMISSIONS.inboxRead}
                />
              }
            >
              <Route path="approvals/inbox" element={<ApprovalInboxPage />} />
              <Route
                path="approvals/inbox/:requisitionId"
                element={<ApprovalDetailsPage />}
              />
            </Route>
            <Route
              element={
                <PermissionRoute permission={DELIVERY_PERMISSIONS.read} />
              }
            >
              <Route path="deliveries" element={<DeliveriesPage />} />
            </Route>
            <Route path="reports" element={<PlaceholderPage />} />
            <Route
              element={
                <PermissionRoute permission={MENU_PERMISSIONS.read} />
              }
            >
              <Route
                path="settings/menu-items"
                element={<MenuItemsPage />}
              />
            </Route>
            <Route path="settings" element={<PlaceholderPage />} />

            <Route path="*" element={<PlaceholderPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
