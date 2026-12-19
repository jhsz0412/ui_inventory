import type { ReactNode } from "react";
import {
  CalendarDays,
  LoaderCircle,
  Mail,
  PenLine,
  Phone,
  UserRound,
} from "lucide-react";

import EmployeeImage from "@/features/organization/employees/components/EmployeeImage";

import StatusBadge from "@/features/organization/shared/components/StatusBadge";
import {
  AccountAccessBadge,
  EmployeeAccountBadge,
} from "@/features/organization/shared/components/AccountStatusBadge";
import { useDepartments } from "@/features/organization/departments/hooks/use-departments";
import { useEmployee } from "@/features/organization/employees/hooks/use-employees";
import { usePositions } from "@/features/organization/positions/hooks/use-positions";
import type { Employee } from "@/features/organization/employees/types/employee";
import type { User } from "@/features/organization/users/types/user";
import {
  getEmployeeDisplayName,
  getEmployeeInitials,
} from "@/features/organization/employees/utils/employee-utils";
import { getAccountAccessInfo } from "@/features/organization/shared/utils/account-status";
import { formatDateTime } from "@/features/organization/shared/utils/date";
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

type EmployeeDetailsDialogProps = {
  employeeId: string;
  linkedUser?: User | null;
  accountsLoading?: boolean;
  accountInfoError?: string;
  onClose: () => void;
  onEdit: (employeeId: string) => void;
  onStatusChange: (employee: Employee) => void;
  onViewUserAccount?: (userId: string) => void;
  canEdit?: boolean;
  canChangeStatus?: boolean;
};

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This employee could not be found. It may have been removed.";
    }

    return error.message;
  }

  return "Unable to load the employee details. Please try again.";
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

export default function EmployeeDetailsDialog({
  employeeId,
  linkedUser,
  accountsLoading = false,
  accountInfoError = "",
  onClose,
  onEdit,
  onStatusChange,
  onViewUserAccount,
  canEdit = true,
  canChangeStatus = true,
}: EmployeeDetailsDialogProps) {
  const employeeQuery = useEmployee(employeeId);
  const departmentsQuery = useDepartments();
  const positionsQuery = usePositions();

  const employee = employeeQuery.data;
  const displayName = employee ? getEmployeeDisplayName(employee) : "";
  const accountAccess = linkedUser
    ? getAccountAccessInfo(linkedUser.isActive, employee?.isActive)
    : null;

  const departmentName = departmentsQuery.data?.find(
    (department) => department.id === employee?.departmentId,
  )?.name;

  const positionName = employee?.positionId
    ? positionsQuery.data?.find(
        (position) => position.id === employee.positionId,
      )?.name
    : null;

  const departmentLabel =
    departmentName ??
    (departmentsQuery.isError
      ? "Unavailable"
      : departmentsQuery.isPending
        ? "Loading..."
        : "—");

  const positionLabel = employee?.positionId
    ? positionName ??
      (positionsQuery.isError
        ? "Unavailable"
        : positionsQuery.isPending
          ? "Loading..."
          : "—")
    : "Not assigned";

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Employee details</DialogTitle>
          <DialogDescription>
            View employee information, assignment, and record status.
          </DialogDescription>
        </DialogHeader>

        {employeeQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading employee details...
          </div>
        ) : employeeQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load employee details</p>
            <p className="text-sm text-muted-foreground">
              {getLoadErrorMessage(employeeQuery.error)}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void employeeQuery.refetch()}
                className="h-10 px-4"
              >
                Try again
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={onClose}
                className="h-10 px-4"
              >
                Close
              </Button>
            </div>
          </div>
        ) : employee ? (
          <>
            <div className="flex items-start gap-4 rounded-xl border border-border bg-muted/30 p-4">
              {employee.hasProfilePicture ? (
                <EmployeeImage
                  employeeId={employee.id}
                  kind="profile-picture"
                  updatedAt={employee.profilePictureUpdatedAtUtc}
                  alt={`${displayName} profile picture`}
                  className="size-12 shrink-0 rounded-full object-cover"
                  fallback={
                    <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {getEmployeeInitials(employee)}
                    </span>
                  }
                />
              ) : (
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                  {getEmployeeInitials(employee)}
                </span>
              )}

              <div className="min-w-0">
                <p className="truncate text-base font-semibold">
                  {displayName}
                </p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {employee.employeeNumber}
                </p>
                <StatusBadge
                  isActive={employee.isActive}
                  className="mt-2"
                />
              </div>
            </div>

            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailItem label="Department">{departmentLabel}</DetailItem>
              <DetailItem label="Position">{positionLabel}</DetailItem>

              <DetailItem label="Work email">
                {employee.workEmail ? (
                  <a
                    href={`mailto:${employee.workEmail}`}
                    className="inline-flex items-center gap-2 text-primary hover:underline"
                  >
                    <Mail className="size-4 shrink-0" aria-hidden="true" />
                    <span className="break-all">{employee.workEmail}</span>
                  </a>
                ) : (
                  "—"
                )}
              </DetailItem>

              <DetailItem label="Contact number">
                {employee.contactNumber ? (
                  <a
                    href={`tel:${employee.contactNumber}`}
                    className="inline-flex items-center gap-2 text-primary hover:underline"
                  >
                    <Phone className="size-4 shrink-0" aria-hidden="true" />
                    {employee.contactNumber}
                  </a>
                ) : (
                  "—"
                )}
              </DetailItem>

              <DetailItem label="Employee status">
                <StatusBadge isActive={employee.isActive} />
              </DetailItem>

              <DetailItem label="Date created">
                <span className="inline-flex items-center gap-2">
                  <CalendarDays
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  {formatDateTime(employee.createdAtUtc)}
                </span>
              </DetailItem>
            </dl>

            <section className="rounded-xl border border-border">
              <header className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <PenLine
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  Signature
                </h3>
              </header>

              <div className="p-4">
                {employee.hasSignatureImage ? (
                  <div className="flex min-h-28 items-center justify-center rounded-lg border border-border bg-background p-3">
                    <EmployeeImage
                      employeeId={employee.id}
                      kind="signature-image"
                      updatedAt={employee.signatureImageUpdatedAtUtc}
                      alt={`${displayName} signature`}
                      className="max-h-28 max-w-full object-contain"
                      fallback={
                        <span className="text-sm text-muted-foreground">
                          Signature image not available.
                        </span>
                      }
                    />
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No signature image on file.
                  </p>
                )}
              </div>
            </section>

            <section className="rounded-xl border border-border">
              <header className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                  <UserRound
                    className="size-4 text-muted-foreground"
                    aria-hidden="true"
                  />
                  User account
                </h3>
                {linkedUser && (
                  <EmployeeAccountBadge user={linkedUser} />
                )}
              </header>

              <div className="p-4">
                {accountsLoading ? (
                  <p
                    role="status"
                    className="flex items-center gap-2 text-sm text-muted-foreground"
                  >
                    <LoaderCircle
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    Checking for a linked user account...
                  </p>
                ) : accountInfoError ? (
                  <p className="text-sm text-muted-foreground">
                    {accountInfoError}
                  </p>
                ) : linkedUser ? (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{linkedUser.userName}</p>
                      <AccountAccessBadge
                        userIsActive={linkedUser.isActive}
                        employeeIsActive={employee.isActive}
                      />
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {linkedUser.email}
                    </p>
                    <p className="text-xs leading-5 text-muted-foreground">
                      {accountAccess?.description}
                    </p>
                    {onViewUserAccount && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => onViewUserAccount(linkedUser.id)}
                        className="h-9 px-3"
                      >
                        <UserRound
                          className="size-4"
                          aria-hidden="true"
                        />
                        View user account
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <EmployeeAccountBadge user={null} />
                    <p className="text-sm text-muted-foreground">
                      This employee does not have a linked user account. Account
                      creation is managed separately from the Users screen.
                    </p>
                  </div>
                )}
              </div>
            </section>

            <div className="rounded-lg border border-border bg-background p-3 text-xs leading-5 text-muted-foreground">
              Employee records and login accounts are separate. Creating or
              activating an employee does not create or reactivate a user
              account, and employee status changes do not alter user roles or
              permissions.
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={onClose}
                className="h-10 px-4"
              >
                Close
              </Button>
              {canChangeStatus && (
                <Button
                  type="button"
                  variant={employee.isActive ? "destructive" : "default"}
                  onClick={() => onStatusChange(employee)}
                  className="h-10 px-4"
                >
                  {employee.isActive ? "Deactivate" : "Activate"}
                </Button>
              )}
              {canEdit && (
                <Button
                  type="button"
                  onClick={() => onEdit(employee.id)}
                  className="h-10 px-4"
                >
                  Edit employee
                </Button>
              )}
            </DialogFooter>
          </>
        ) : (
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
        )}
      </DialogContent>
    </Dialog>
  );
}
