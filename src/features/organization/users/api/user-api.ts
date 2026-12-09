import { apiRequest } from "@/services/api-client";
import type { User } from "@/features/organization/users/types/user";

export type CreateUserRequest = {
  employeeId: string;
  userName: string;
  email: string;
  password: string;
};

export type UpdateUserRequest = {
  employeeId: string;
  userName: string;
  email: string;
};

export type ChangePasswordRequest = {
  currentPassword: string;
  newPassword: string;
};

export function getUsers() {
  return apiRequest<User[]>("/api/identity/users");
}

export function getUser(id: string) {
  return apiRequest<User>(`/api/identity/users/${id}`);
}

export function createUser(request: CreateUserRequest) {
  return apiRequest<User>("/api/identity/users", {
    method: "POST",
    body: request,
  });
}

export function updateUser(id: string, request: UpdateUserRequest) {
  return apiRequest<User>(`/api/identity/users/${id}`, {
    method: "PUT",
    body: request,
  });
}

export function updateUserStatus(id: string, isActive: boolean) {
  return apiRequest<void>(`/api/identity/users/${id}/status`, {
    method: "PATCH",
    body: { isActive },
  });
}

export function changePassword(request: ChangePasswordRequest) {
  return apiRequest<void>("/api/identity/me/change-password", {
    method: "POST",
    body: request,
  });
}
