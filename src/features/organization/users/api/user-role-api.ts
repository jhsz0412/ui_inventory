import { apiRequest } from "@/services/api-client";
import type { Role } from "@/features/organization/roles/types/role";
import type { User } from "@/features/organization/users/types/user";

export type AssignRoleToUserRequest = {
  roleId: string;
};

export type ReplaceUserRolesRequest = {
  roleIds: string[];
};

export function getUserRoles(userId: string) {
  return apiRequest<Role[]>(`/api/identity/users/${userId}/roles`);
}

export function assignRoleToUser(userId: string, roleId: string) {
  return apiRequest<Role[]>(`/api/identity/users/${userId}/roles`, {
    method: "POST",
    body: { roleId } satisfies AssignRoleToUserRequest,
  });
}

export function replaceUserRoles(userId: string, roleIds: string[]) {
  return apiRequest<Role[]>(`/api/identity/users/${userId}/roles`, {
    method: "PUT",
    body: { roleIds } satisfies ReplaceUserRolesRequest,
  });
}

export function removeRoleFromUser(userId: string, roleId: string) {
  return apiRequest<Role[]>(
    `/api/identity/users/${userId}/roles/${roleId}`,
    {
      method: "DELETE",
    },
  );
}

export function getUsersForRole(roleId: string) {
  return apiRequest<User[]>(`/api/identity/roles/${roleId}/users`);
}
