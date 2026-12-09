import { apiRequest } from "@/services/api-client";
import type { Employee } from "@/features/organization/employees/types/employee";

export type CreateEmployeeRequest = {
  employeeNumber: string;
  firstName: string;
  lastName: string;
  departmentId: string;
  positionId: string | null;
  middleName: string | null;
  workEmail: string | null;
  contactNumber: string | null;
};

export type UpdateEmployeeRequest = Omit<CreateEmployeeRequest, "employeeNumber">;

export function getEmployees() {
  return apiRequest<Employee[]>("/api/employees");
}

export function getEmployee(id: string) {
  return apiRequest<Employee>(`/api/employees/${id}`);
}

export function createEmployee(request: CreateEmployeeRequest) {
  return apiRequest<Employee>("/api/employees", {
    method: "POST",
    body: request,
  });
}

export function updateEmployee(id: string, request: UpdateEmployeeRequest) {
  return apiRequest<Employee>(`/api/employees/${id}`, {
    method: "PUT",
    body: request,
  });
}

export function updateEmployeeStatus(id: string, isActive: boolean) {
  return apiRequest<void>(`/api/employees/${id}/status`, {
    method: "PATCH",
    body: { isActive },
  });
}
