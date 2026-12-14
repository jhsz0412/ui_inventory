import type { ReactNode } from "react";
import { Building2, CalendarDays, LoaderCircle } from "lucide-react";

import { useDepartment } from "@/features/organization/departments/hooks/use-departments";
import type { Department } from "@/features/organization/departments/types/department";
import StatusBadge from "@/features/organization/shared/components/StatusBadge";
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

type DepartmentDetailsDialogProps = {
  departmentId: string;
  onClose: () => void;
  onEdit: (departmentId: string) => void;
  onStatusChange: (department: Department) => void;
  canEdit?: boolean;
  canChangeStatus?: boolean;
};

function getLoadErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This department could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return "You do not have permission to view this department.";
    }

    return error.message;
  }

  return "Unable to load the department details. Please try again.";
}

function DetailItem({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-muted/20 p-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </dt>
      <dd className="mt-1 break-words text-sm font-medium">{children}</dd>
    </div>
  );
}

export default function DepartmentDetailsDialog({
  departmentId,
  onClose,
  onEdit,
  onStatusChange,
  canEdit = true,
  canChangeStatus = true,
}: DepartmentDetailsDialogProps) {
  const departmentQuery = useDepartment(departmentId);
  const department = departmentQuery.data;

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Department details</DialogTitle>
          <DialogDescription>
            View department information and record status.
          </DialogDescription>
        </DialogHeader>

        {departmentQuery.isPending ? (
          <div
            role="status"
            className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground"
          >
            <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            Loading department details...
          </div>
        ) : departmentQuery.isError ? (
          <div className="space-y-4 py-4 text-center">
            <p className="font-medium">Unable to load department details</p>
            <p className="text-sm text-muted-foreground">
              {getLoadErrorMessage(departmentQuery.error)}
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => void departmentQuery.refetch()}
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
        ) : department ? (
          <>
            <div className="flex items-start gap-4 rounded-xl border border-border bg-muted/30 p-4">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Building2 className="size-5" aria-hidden="true" />
              </span>

              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {department.code}
                </p>
                <p className="mt-0.5 truncate text-base font-semibold">
                  {department.name}
                </p>
                <StatusBadge isActive={department.isActive} className="mt-2" />
              </div>
            </div>

            <dl className="grid gap-3 sm:grid-cols-2">
              <DetailItem label="Department code">{department.code}</DetailItem>
              <DetailItem label="Department name">{department.name}</DetailItem>

              <DetailItem label="Status">
                <StatusBadge isActive={department.isActive} />
              </DetailItem>

              <DetailItem label="Date created">
                <span className="inline-flex items-center gap-2">
                  <CalendarDays
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                  {formatDateTime(department.createdAtUtc)}
                </span>
              </DetailItem>
            </dl>

            <div className="rounded-lg border border-border bg-background p-3 text-xs leading-5 text-muted-foreground">
              Deactivating a department does not delete it. Inactive
              departments cannot be selected for new employee assignments.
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
                  variant={department.isActive ? "destructive" : "default"}
                  onClick={() => onStatusChange(department)}
                  className="h-10 px-4"
                >
                  {department.isActive ? "Deactivate" : "Activate"}
                </Button>
              )}
              {canEdit && (
                <Button
                  type="button"
                  onClick={() => onEdit(department.id)}
                  className="h-10 px-4"
                >
                  Edit department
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
