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

export type EmployeeImageFiles = {
  profilePicture?: File | null;
  signatureImage?: File | null;
  removeProfilePicture?: boolean;
  removeSignatureImage?: boolean;
};

function appendIfPresent(
  formData: FormData,
  key: string,
  value: string | null | undefined,
) {
  if (value !== null && value !== undefined) {
    formData.append(key, value);
  }
}

function buildEmployeeFormData(
  request: CreateEmployeeRequest | UpdateEmployeeRequest,
  images: EmployeeImageFiles,
) {
  const formData = new FormData();

  if ("employeeNumber" in request) {
    formData.append("employeeNumber", request.employeeNumber);
  }

  formData.append("firstName", request.firstName);
  formData.append("lastName", request.lastName);
  formData.append("departmentId", request.departmentId);
  appendIfPresent(formData, "positionId", request.positionId);
  appendIfPresent(formData, "middleName", request.middleName);
  appendIfPresent(formData, "workEmail", request.workEmail);
  appendIfPresent(formData, "contactNumber", request.contactNumber);

  if (images.profilePicture) {
    formData.append("profilePicture", images.profilePicture);
  }

  if (images.signatureImage) {
    formData.append("signatureImage", images.signatureImage);
  }

  if (images.removeProfilePicture) {
    formData.append("removeProfilePicture", "true");
  }

  if (images.removeSignatureImage) {
    formData.append("removeSignatureImage", "true");
  }

  return formData;
}

export function getEmployees() {
  return apiRequest<Employee[]>("/api/employees");
}

export function getEmployee(id: string) {
  return apiRequest<Employee>(`/api/employees/${id}`);
}

export function getCurrentEmployee() {
  return apiRequest<Employee>("/api/employees/me");
}

export function createEmployee(
  request: CreateEmployeeRequest,
  images: EmployeeImageFiles = {},
) {
  return apiRequest<Employee>("/api/employees", {
    method: "POST",
    body: buildEmployeeFormData(request, images),
  });
}

export function updateEmployee(
  id: string,
  request: UpdateEmployeeRequest,
  images: EmployeeImageFiles = {},
) {
  return apiRequest<Employee>(`/api/employees/${id}`, {
    method: "PUT",
    body: buildEmployeeFormData(request, images),
  });
}

export function updateEmployeeStatus(id: string, isActive: boolean) {
  return apiRequest<void>(`/api/employees/${id}/status`, {
    method: "PATCH",
    body: { isActive },
  });
}
