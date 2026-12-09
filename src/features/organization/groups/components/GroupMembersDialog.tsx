import { useEffect, useMemo, useState } from "react";
import {
  Copy,
  LoaderCircle,
  Search,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";

import AddGroupMembersDialog from "@/features/organization/groups/components/AddGroupMembersDialog";
import CopyGroupMembersDialog from "@/features/organization/groups/components/CopyGroupMembersDialog";
import RemoveGroupMemberDialog from "@/features/organization/groups/components/RemoveGroupMemberDialog";
import { useGroupMembers } from "@/features/organization/groups/hooks/use-group-members";
import type { GroupMember } from "@/features/organization/groups/types/group-member";
import type { Group } from "@/features/organization/groups/types/group";
import {
  getGroupMemberInitials,
  getGroupMemberName,
} from "@/features/organization/groups/utils/group-utils";
import { useDepartments } from "@/features/organization/departments/hooks/use-departments";
import { useEmployees } from "@/features/organization/employees/hooks/use-employees";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

type GroupMembersDialogProps = {
  group: Group;
  onClose: () => void;
};

function getMembersErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This group could not be found. It may have been removed.";
    }

    return error.message;
  }

  return "Unable to load the group members. Please try again.";
}

export default function GroupMembersDialog({
  group,
  onClose,
}: GroupMembersDialogProps) {
  const membersQuery = useGroupMembers(group.id);
  const employeesQuery = useEmployees();
  const departmentsQuery = useDepartments();

  const [search, setSearch] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isCopyOpen, setIsCopyOpen] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<GroupMember | null>(
    null,
  );
  const [successMessage, setSuccessMessage] = useState("");

  const members = useMemo(
    () => membersQuery.data ?? [],
    [membersQuery.data],
  );

  const memberIds = useMemo(
    () => new Set(members.map((member) => member.employeeId)),
    [members],
  );

  const employeeMap = useMemo(
    () =>
      new Map(
        (employeesQuery.data ?? []).map((employee) => [
          employee.id,
          employee,
        ]),
      ),
    [employeesQuery.data],
  );

  const departmentNames = useMemo(
    () =>
      new Map(
        (departmentsQuery.data ?? []).map((department) => [
          department.id,
          department.name,
        ]),
      ),
    [departmentsQuery.data],
  );

  const activeMemberCount = useMemo(
    () =>
      members.filter(
        (member) => employeeMap.get(member.employeeId)?.isActive,
      ).length,
    [members, employeeMap],
  );

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return members;

    return members.filter((member) => {
      const departmentName = departmentNames.get(member.departmentId) ?? "";
      const fullName = `${member.firstName} ${member.lastName}`.toLowerCase();
      const listName =
        `${member.lastName}, ${member.firstName}`.toLowerCase();

      return (
        member.employeeNumber.toLowerCase().includes(query) ||
        member.firstName.toLowerCase().includes(query) ||
        member.lastName.toLowerCase().includes(query) ||
        fullName.includes(query) ||
        listName.includes(query) ||
        departmentName.toLowerCase().includes(query)
      );
    });
  }, [members, search, departmentNames]);

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 4000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  function handleAddSuccess(eligibleEmployees: number) {
    setIsAddOpen(false);
    setSuccessMessage(
      `Membership processed for ${eligibleEmployees} eligible employee${
        eligibleEmployees === 1 ? "" : "s"
      }.`,
    );
  }

  function handleCopySuccess(sourceMembers: number) {
    setIsCopyOpen(false);
    setSuccessMessage(
      `Membership copied. ${sourceMembers} source member${
        sourceMembers === 1 ? "" : "s"
      } processed.`,
    );
  }

  function handleRemoveSuccess(member: GroupMember) {
    setMemberToRemove(null);
    setSuccessMessage(
      `${getGroupMemberName(member)} was removed from the group.`,
    );
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Group members</DialogTitle>
          <DialogDescription>
            {group.name} ({group.code})
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            {membersQuery.isPending
              ? "Loading members..."
              : `${members.length} member${members.length === 1 ? "" : "s"}`}
            {employeesQuery.isSuccess && members.length > 0
              ? ` · ${activeMemberCount} active`
              : ""}
          </p>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsCopyOpen(true)}
              className="h-9 px-3"
            >
              <Copy className="size-4" aria-hidden="true" />
              Copy members
            </Button>
            <Button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="h-9 px-3"
            >
              <UserPlus className="size-4" aria-hidden="true" />
              Add members
            </Button>
          </div>
        </div>

        {successMessage && (
          <div
            role="status"
            className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
          >
            {successMessage}
          </div>
        )}

        {membersQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading members...
          </div>
        ) : membersQuery.isError ? (
          <div className="space-y-4 py-6 text-center">
            <p className="font-medium">Unable to load group members</p>
            <p className="text-sm text-muted-foreground">
              {getMembersErrorMessage(membersQuery.error)}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => void membersQuery.refetch()}
              className="h-10 px-4"
            >
              Try again
            </Button>
          </div>
        ) : members.length === 0 ? (
          <div className="flex flex-col items-center p-10 text-center">
            <span className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Users className="size-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-medium">No members yet</p>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              Add employees individually, by department, or include all active
              employees.
            </p>
            <Button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="mt-4 h-10 px-4"
            >
              <UserPlus className="size-4" aria-hidden="true" />
              Add members
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="relative">
              <label htmlFor="group-member-search" className="sr-only">
                Search group members
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="group-member-search"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search number, name, or department..."
                className="h-10 pl-9"
              />
            </div>

            {filteredMembers.length === 0 ? (
              <p className="rounded-lg border border-border p-6 text-center text-sm text-muted-foreground">
                No members match your search.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/50 text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th
                        scope="col"
                        className="whitespace-nowrap px-3 py-2.5 font-medium"
                      >
                        Employee number
                      </th>
                      <th
                        scope="col"
                        className="whitespace-nowrap px-3 py-2.5 font-medium"
                      >
                        Employee name
                      </th>
                      <th
                        scope="col"
                        className="whitespace-nowrap px-3 py-2.5 font-medium"
                      >
                        Department
                      </th>
                      <th
                        scope="col"
                        className="whitespace-nowrap px-3 py-2.5 font-medium"
                      >
                        Status
                      </th>
                      <th
                        scope="col"
                        className="whitespace-nowrap px-3 py-2.5 text-right font-medium"
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-border">
                    {filteredMembers.map((member) => {
                      const employee = employeeMap.get(member.employeeId);
                      const departmentName = departmentNames.get(
                        member.departmentId,
                      );

                      return (
                        <tr key={member.employeeId} className="hover:bg-muted/30">
                          <td className="whitespace-nowrap px-3 py-2.5 font-medium">
                            {member.employeeNumber}
                          </td>

                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2.5">
                              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
                                {getGroupMemberInitials(member)}
                              </span>
                              <span className="whitespace-nowrap font-medium">
                                {getGroupMemberName(member)}
                              </span>
                            </div>
                          </td>

                          <td className="whitespace-nowrap px-3 py-2.5">
                            {departmentName ?? "—"}
                          </td>

                          <td className="whitespace-nowrap px-3 py-2.5">
                            {employee ? (
                              <StatusBadge isActive={employee.isActive} />
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>

                          <td className="whitespace-nowrap px-3 py-2.5">
                            <div className="flex items-center justify-end">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => setMemberToRemove(member)}
                                aria-label={`Remove ${getGroupMemberName(
                                  member,
                                )} from the group`}
                                title="Remove member"
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                              >
                                <UserMinus
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 px-4"
          >
            Close
          </Button>
        </DialogFooter>

        {isAddOpen && (
          <AddGroupMembersDialog
            groupId={group.id}
            memberIds={memberIds}
            onClose={() => setIsAddOpen(false)}
            onSuccess={handleAddSuccess}
          />
        )}

        {isCopyOpen && (
          <CopyGroupMembersDialog
            groupId={group.id}
            onClose={() => setIsCopyOpen(false)}
            onSuccess={handleCopySuccess}
          />
        )}

        {memberToRemove && (
          <RemoveGroupMemberDialog
            groupId={group.id}
            member={memberToRemove}
            onClose={() => setMemberToRemove(null)}
            onSuccess={handleRemoveSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
