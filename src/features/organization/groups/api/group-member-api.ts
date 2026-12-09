import { apiRequest } from "@/services/api-client";
import type { GroupMember } from "@/features/organization/groups/types/group-member";

export type AddGroupMembersRequest = {
  employeeIds: string[] | null;
  departmentId: string | null;
  includeAllEmployees: boolean;
};

export type AddGroupMembersResponse = {
  message: string;
  eligibleEmployees: number;
};

export type CopyGroupMembersResponse = {
  message: string;
  sourceMembers: number;
};

export function getGroupMembers(groupId: string) {
  return apiRequest<GroupMember[]>(`/api/groups/${groupId}/members`);
}

export function addGroupMembers(
  groupId: string,
  request: AddGroupMembersRequest,
) {
  return apiRequest<AddGroupMembersResponse>(
    `/api/groups/${groupId}/members`,
    {
      method: "POST",
      body: request,
    },
  );
}

export function copyGroupMembers(groupId: string, sourceGroupId: string) {
  return apiRequest<CopyGroupMembersResponse>(
    `/api/groups/${groupId}/members/copy-from/${sourceGroupId}`,
    {
      method: "POST",
    },
  );
}

export function removeGroupMember(groupId: string, employeeId: string) {
  return apiRequest<void>(
    `/api/groups/${groupId}/members/${employeeId}`,
    {
      method: "DELETE",
    },
  );
}
