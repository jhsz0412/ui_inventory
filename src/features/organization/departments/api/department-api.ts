import { apiRequest } from "@/services/api-client";
import type { Department } from "@/features/organization/departments/types/department";

export type CreateDepartmentRequest = {
  code: string;
  name: string;
};

export type UpdateDepartmentRequest = CreateDepartmentRequest;

export function getDepartments() {
  return apiRequest<Department[]>("/api/departments");
}

export function getDepartment(id: string) {
  return apiRequest<Department>(`/api/departments/${id}`);
}

export function createDepartment(request: CreateDepartmentRequest) {
  return apiRequest<Department>("/api/departments", {
    method: "POST",
    body: request,
  });
}

export function updateDepartment(
  id: string,
  request: UpdateDepartmentRequest,
) {
  return apiRequest<Department>(`/api/departments/${id}`, {
    method: "PUT",
    body: request,
  });
}

export function updateDepartmentStatus(id: string, isActive: boolean) {
  return apiRequest<void>(`/api/departments/${id}/status`, {
    method: "PATCH",
    body: { isActive },
  });
}

export function setDepartmentProcessing(
  id: string,
  isProcessingDepartment: boolean,
) {
  return apiRequest<Department>(`/api/departments/${id}/processing`, {
    method: "PUT",
    body: { isProcessingDepartment },
  });
}
