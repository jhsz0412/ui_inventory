import type { GroupMember } from "@/features/organization/groups/types/group-member";

export function getGroupMemberName(
  member: Pick<GroupMember, "firstName" | "lastName">,
) {
  return `${member.lastName}, ${member.firstName}`;
}

export function getGroupMemberInitials(
  member: Pick<GroupMember, "firstName" | "lastName">,
) {
  return `${member.firstName.charAt(0)}${member.lastName.charAt(0)}`
    .toUpperCase()
    .trim();
}
