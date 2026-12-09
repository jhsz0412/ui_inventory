import { BrowserRouter, Route, Routes } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import PlaceholderPage from "@/components/shared/PlaceholderPage";
import DashboardPage from "@/features/dashboard/pages/DashboardPage";
import LoginPage from "@/features/auth/pages/LoginPage";
import ProtectedRoute from "@/app/router/ProtectedRoute";
import InventoryItemsPage from "@/features/inventory/pages/InventoryItemsPage";
import MenuItemsPage from "@/features/menu/pages/MenuItemsPage";
import MenuGroupAssignmentsPage from "@/features/menu/pages/MenuGroupAssignmentsPage";
import EmployeesPage from "@/features/organization/employees/pages/EmployeesPage";
import DepartmentsPage from "@/features/organization/departments/pages/DepartmentsPage";
import GroupsPage from "@/features/organization/groups/pages/GroupsPage";
import PositionsPage from "@/features/organization/positions/pages/PositionsPage";
import UsersPage from "@/features/organization/users/pages/UsersPage";
import RolesPage from "@/features/organization/roles/pages/RolesPage";
import PermissionsPage from "@/features/organization/permissions/pages/PermissionsPage";

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route index element={<DashboardPage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="organization/employees" element={<EmployeesPage />} />
            <Route
              path="organization/departments"
              element={<DepartmentsPage />}
            />
            <Route path="organization/groups" element={<GroupsPage />} />
            <Route path="organization/positions" element={<PositionsPage />} />
            <Route path="organization/users" element={<UsersPage />} />
            <Route path="organization/roles" element={<RolesPage />} />
            <Route
              path="organization/permissions"
              element={<PermissionsPage />}
            />
            <Route path="inventory/items" element={<InventoryItemsPage />} />
            <Route path="inventory/categories" element={<PlaceholderPage />} />
            <Route path="inventory/warehouses" element={<PlaceholderPage />} />
            <Route
              path="settings/menu-groups"
              element={<MenuGroupAssignmentsPage />}
            />
            <Route
              path="inventory/stock-movements"
              element={<PlaceholderPage />}
            />

            <Route path="requisitions" element={<PlaceholderPage />} />
            <Route path="deliveries" element={<PlaceholderPage />} />
            <Route path="reports" element={<PlaceholderPage />} />
            <Route path="settings/menu-items" element={<MenuItemsPage />} />
            <Route path="settings" element={<PlaceholderPage />} />

            <Route path="*" element={<PlaceholderPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
