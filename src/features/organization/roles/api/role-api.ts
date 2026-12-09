import { apiRequest } from "@/services/api-client";
import type { Role } from "@/features/organization/roles/types/role";

export type CreateRoleRequest = {
  name: string;
  description: string | null;
};

export type UpdateRoleRequest = CreateRoleRequest;

export function getRoles() {
  return apiRequest<Role[]>("/api/identity/roles");
}

export function getRole(id: string) {
  return apiRequest<Role>(`/api/identity/roles/${id}`);
}

export function createRole(request: CreateRoleRequest) {
  return apiRequest<Role>("/api/identity/roles", {
    method: "POST",
    body: request,
  });
}

export function updateRole(id: string, request: UpdateRoleRequest) {
  return apiRequest<Role>(`/api/identity/roles/${id}`, {
    method: "PUT",
    body: request,
  });
}

export function deleteRole(id: string) {
  return apiRequest<void>(`/api/identity/roles/${id}`, {
    method: "DELETE",
  });
}
