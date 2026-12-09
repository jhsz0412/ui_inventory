import { apiRequest } from "@/services/api-client";
import type { Group } from "@/features/organization/groups/types/group";

export type CreateGroupRequest = {
  code: string;
  name: string;
};

export type UpdateGroupRequest = CreateGroupRequest;

export function getGroups() {
  return apiRequest<Group[]>("/api/groups");
}

export function getGroup(id: string) {
  return apiRequest<Group>(`/api/groups/${id}`);
}

export function createGroup(request: CreateGroupRequest) {
  return apiRequest<Group>("/api/groups", {
    method: "POST",
    body: request,
  });
}

export function updateGroup(id: string, request: UpdateGroupRequest) {
  return apiRequest<Group>(`/api/groups/${id}`, {
    method: "PUT",
    body: request,
  });
}

export function updateGroupStatus(id: string, isActive: boolean) {
  return apiRequest<void>(`/api/groups/${id}/status`, {
    method: "PATCH",
    body: { isActive },
  });
}
