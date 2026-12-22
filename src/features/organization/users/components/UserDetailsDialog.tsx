import type { ReactNode } from "react";
import {
  BriefcaseBusiness,
  CalendarDays,
  LoaderCircle,
  Pencil,
  Power,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";

import { useUser } from "@/features/organization/users/hooks/use-users";
import { useEmployees } from "@/features/organization/employees/hooks/use-employees";
import EmployeeImage from "@/features/organization/employees/components/EmployeeImage";
import { getEmployeeInitials } from "@/features/organization/employees/utils/employee-utils";
import type { User as UserType } from "@/features/organization/users/types/user";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import { AccountAccessBadge } from "@/features/organization/shared/components/AccountStatusBadge";
import { getAccountAccessInfo } from "@/features/organization/shared/utils/account-status";
import { formatDateTime } from "@/features/organization/shared/utils/date";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

type UserDetailsDialogProps = {
  userId: string;
  onClose: () => void;
  onEdit: (userId: string) => void;
  onStatusChange: (user: UserType) => void;
  onManageRoles?: (user: UserType) => void;
  onViewEmployee?: (employeeId: string) => void;
  canEdit?: boolean;
  canChangeStatus?: boolean;
  canManageRoles?: boolean;
};

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This user could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return "You do not have permission to view this user.";
    }

    return error.message;
  }

  return "Unable to load the user details. Please try again.";
}

function DetailItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm font-medium">{children}</dd>
    </div>
  );
}

export default function UserDetailsDialog({
  userId,
  onClose,
  onEdit,
  onStatusChange,
  onManageRoles,
  onViewEmployee,
  canEdit = true,
  canChangeStatus = true,
  canManageRoles = false,
}: UserDetailsDialogProps) {
  const userQuery = useUser(userId);
  const employeesQuery = useEmployees();

  const user = userQuery.data;

  const employee = employeesQuery.data?.find(
    (candidate) => candidate.id === user?.employeeId,
  );

  const accountAccess = user
    ? getAccountAccessInfo(user.isActive, employee?.isActive)
    : null;

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent className="max-w-2xl">
        <SheetHeader>
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Organization
          </p>
          <SheetTitle className="mt-1">User details</SheetTitle>
          <SheetDescription className="mt-1">
            Review user account information, linked employee status, and access.
          </SheetDescription>
        </SheetHeader>

        {userQuery.isPending ? (
          <SheetBody className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading user details...
          </SheetBody>
        ) : userQuery.isError ? (
          <SheetBody className="space-y-4 text-center">
            <p className="font-medium">Unable to load user details</p>
            <p className="text-sm text-muted-foreground">
              {getLoadErrorMessage(userQuery.error)}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void userQuery.refetch()}
                className="h-10 px-4"
              >
                Try again
              </Button>
            </div>
          </SheetBody>
        ) : user ? (
          <SheetBody className="space-y-5">
            <div className="flex items-start gap-4 rounded-xl border border-border bg-muted/30 p-4">
              {employee?.hasProfilePicture ? (
                <EmployeeImage
                  employeeId={employee.id}
                  kind="profile-picture"
                  updatedAt={employee.profilePictureUpdatedAtUtc}
                  alt={`${employee.firstName} ${employee.lastName} profile picture`}
                  className="size-12 shrink-0 rounded-full object-cover"
                  fallback={
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {getEmployeeInitials(employee)}
                    </span>
                  }
                />
              ) : (
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <UserIcon className="size-5" aria-hidden="true" />
                </span>
              )}

              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {user.userName}
                </p>
                <p className="mt-0.5 truncate text-base font-semibold">
                  {user.email}
                </p>
                <StatusBadge isActive={user.isActive} className="mt-2" />
              </div>
            </div>

            {((canManageRoles && onManageRoles) || (employee && onViewEmployee)) && (
              <div className="flex flex-wrap gap-2">
                {canManageRoles && onManageRoles && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onManageRoles(user)}
                    className="h-9 px-3"
                  >
                    <ShieldCheck className="size-4" aria-hidden="true" />
                    Manage roles
                  </Button>
                )}
                {employee && onViewEmployee && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => onViewEmployee(employee.id)}
                    className="h-9 px-3"
                  >
                    <BriefcaseBusiness
                      className="size-4"
                      aria-hidden="true"
                    />
                    View employee
                  </Button>
                )}
              </div>
            )}

            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailItem label="Username">{user.userName}</DetailItem>
              <DetailItem label="Email">{user.email}</DetailItem>
              <DetailItem label="User status">
                <StatusBadge isActive={user.isActive} />
              </DetailItem>
              <DetailItem label="Date created">
                <span className="inline-flex items-center gap-2">
                  <CalendarDays
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  {formatDateTime(user.createdUtc)}
                </span>
              </DetailItem>
              <DetailItem label="Linked employee">
                {employee ? (
                  <button
                    type="button"
                    onClick={() => onViewEmployee?.(employee.id)}
                    disabled={!onViewEmployee}
                    className="inline-flex items-center gap-2 text-left text-primary hover:underline disabled:cursor-default disabled:text-foreground disabled:no-underline"
                    title="View employee record"
                  >
                    <BriefcaseBusiness
                      className="size-4 shrink-0"
                      aria-hidden="true"
                    />
                    <span>
                      {employee.employeeNumber} — {employee.lastName},{" "}
                      {employee.firstName}
                    </span>
                  </button>
                ) : employeesQuery.isError ? (
                  "Unavailable"
                ) : employeesQuery.isPending ? (
                  "Loading..."
                ) : (
                  "—"
                )}
              </DetailItem>
              <DetailItem label="Employee status">
                {employee ? (
                  <StatusBadge isActive={employee.isActive} />
                ) : employeesQuery.isError ? (
                  "Unavailable"
                ) : employeesQuery.isPending ? (
                  "Loading..."
                ) : (
                  "—"
                )}
              </DetailItem>
              <div className="sm:col-span-2">
                <DetailItem label="Sign-in access">
                  {employee ? (
                    <div className="space-y-1">
                      <AccountAccessBadge
                        userIsActive={user.isActive}
                        employeeIsActive={employee.isActive}
                      />
                      <p className="text-xs font-normal leading-5 text-muted-foreground">
                        {accountAccess?.description}
                      </p>
                    </div>
                  ) : employeesQuery.isError ? (
                    "Unavailable"
                  ) : employeesQuery.isPending ? (
                    "Loading..."
                  ) : (
                    "Cannot be determined"
                  )}
                </DetailItem>
              </div>
            </dl>

            <div className="rounded-lg border border-border bg-muted/20 p-3 text-xs leading-5 text-muted-foreground">
              Login eligibility depends on both records. This account can sign in
              only when the user account and the linked employee record are both
              active. Activating or deactivating one record does not change the
              status of the other.
            </div>
          </SheetBody>
        ) : (
          <SheetBody className="text-sm text-muted-foreground">
            This user could not be loaded.
          </SheetBody>
        )}

        <SheetFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 px-4"
          >
            Close
          </Button>
          {canChangeStatus && user && (
            <Button
              type="button"
              variant={user.isActive ? "destructive" : "secondary"}
              onClick={() => onStatusChange(user)}
              className="h-10 px-4"
            >
              <Power className="size-4" aria-hidden="true" />
              {user.isActive ? "Deactivate" : "Activate"}
            </Button>
          )}
          {canEdit && user && (
            <Button
              type="button"
              onClick={() => onEdit(user.id)}
              className="h-10 px-4"
            >
              <Pencil className="size-4" aria-hidden="true" />
              Edit user
            </Button>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
