import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  createEmployee,
  updateEmployee,
  type UpdateEmployeeRequest,
} from "@/features/organization/employees/api/employee-api";
import EmployeeImagePicker from "@/features/organization/employees/components/EmployeeImagePicker";
import { useDepartments } from "@/features/organization/departments/hooks/use-departments";
import { employeesQueryKey } from "@/features/organization/employees/hooks/use-employees";
import { usePositions } from "@/features/organization/positions/hooks/use-positions";
import {
  employeeSchema,
  type EmployeeFormValues,
} from "@/features/organization/employees/schemas/employee-schema";
import type { Employee } from "@/features/organization/employees/types/employee";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type EmployeeFormProps = {
  employee?: Employee;
  onSuccess: () => void;
  onCancel: () => void;
};

const selectClassName =
  "h-10 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20";

const errorClassName = "text-sm text-destructive";

function getErrorMessage(error: unknown, isEditing: boolean) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This employee could not be found. It may have been removed.";
    }

    return error.message;
  }

  return `Unable to ${isEditing ? "update" : "create"} the employee. Please try again.`;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;

  return (
    <p id={id} role="alert" className={errorClassName}>
      {message}
    </p>
  );
}

export default function EmployeeForm({
  employee,
  onSuccess,
  onCancel,
}: EmployeeFormProps) {
  const queryClient = useQueryClient();
  const departmentsQuery = useDepartments();
  const positionsQuery = usePositions();
  const isEditing = Boolean(employee);
  const [profilePictureFile, setProfilePictureFile] = useState<File | null>(
    null,
  );
  const [signatureImageFile, setSignatureImageFile] = useState<File | null>(
    null,
  );
  const [removeProfilePicture, setRemoveProfilePicture] = useState(false);
  const [removeSignatureImage, setRemoveSignatureImage] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<EmployeeFormValues>({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      employeeNumber: employee?.employeeNumber ?? "",
      firstName: employee?.firstName ?? "",
      middleName: employee?.middleName ?? "",
      lastName: employee?.lastName ?? "",
      departmentId: employee?.departmentId ?? "",
      positionId: employee?.positionId ?? "",
      workEmail: employee?.workEmail ?? "",
      contactNumber: employee?.contactNumber ?? "",
    },
  });

  const saveMutation = useMutation({
    mutationFn: (values: EmployeeFormValues) => {
      const request: UpdateEmployeeRequest = {
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        departmentId: values.departmentId,
        positionId: values.positionId || null,
        middleName: values.middleName.trim() || null,
        workEmail: values.workEmail.trim() || null,
        contactNumber: values.contactNumber.trim() || null,
      };

      if (employee) {
        return updateEmployee(employee.id, request, {
          profilePicture: profilePictureFile,
          signatureImage: signatureImageFile,
          removeProfilePicture,
          removeSignatureImage,
        });
      }

      return createEmployee(
        {
          ...request,
          employeeNumber: values.employeeNumber.trim(),
        },
        {
          profilePicture: profilePictureFile,
          signatureImage: signatureImageFile,
        },
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: employeesQueryKey,
      });

      onSuccess();
    },
  });

  const { reset: resetSaveMutation } = saveMutation;

  useEffect(() => {
    if (!saveMutation.isError) return;

    const timeoutId = window.setTimeout(() => {
      resetSaveMutation();
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, [saveMutation.isError, resetSaveMutation]);

  const onSubmit: SubmitHandler<EmployeeFormValues> = (values) => {
    saveMutation.mutate(values);
  };

  const departmentOptions = useMemo(() => {
    return (departmentsQuery.data ?? [])
      .filter(
        (department) =>
          department.isActive || department.id === employee?.departmentId,
      )
      .sort((left, right) => left.name.localeCompare(right.name));
  }, [departmentsQuery.data, employee?.departmentId]);

  const positionOptions = useMemo(() => {
    return (positionsQuery.data ?? [])
      .filter(
        (position) =>
          position.isActive || position.id === employee?.positionId,
      )
      .sort((left, right) => left.name.localeCompare(right.name));
  }, [positionsQuery.data, employee?.positionId]);

  const selectedDepartmentId = useWatch({
    control,
    name: "departmentId",
  });
  const selectedPositionId = useWatch({
    control,
    name: "positionId",
  });

  const selectedDepartment = departmentOptions.find(
    (department) => department.id === selectedDepartmentId,
  );
  const selectedPosition = positionOptions.find(
    (position) => position.id === selectedPositionId,
  );

  const hasSelectableDepartment = departmentOptions.some(
    (department) => department.isActive,
  );
  const hasSelectablePosition = positionOptions.some(
    (position) => position.isActive,
  );

  const selectedDepartmentIsInactive =
    Boolean(selectedDepartment) && !selectedDepartment?.isActive;
  const selectedPositionIsInactive =
    Boolean(selectedPosition) && !selectedPosition?.isActive;

  const optionsLoading =
    departmentsQuery.isPending || positionsQuery.isPending;
  const optionsError = departmentsQuery.isError || positionsQuery.isError;
  const isBusy = saveMutation.isPending || isSubmitting;

  const departmentError = departmentsQuery.isError
    ? departmentsQuery.error instanceof ApiError
      ? departmentsQuery.error.message
      : "Unable to load departments."
    : "";

  const positionError = positionsQuery.isError
    ? positionsQuery.error instanceof ApiError
      ? positionsQuery.error.message
      : "Unable to load positions."
    : "";

  const formError = saveMutation.isError
    ? getErrorMessage(saveMutation.error, isEditing)
    : "";

  const idPrefix = isEditing ? "edit-employee" : "create-employee";

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="min-w-0 space-y-6"
      noValidate
    >
      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-foreground">
          Personal information
        </legend>

        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-number`}>
              Employee number{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id={`${idPrefix}-number`}
              {...register("employeeNumber")}
              readOnly={isEditing}
              aria-required="true"
              aria-invalid={Boolean(errors.employeeNumber)}
              aria-describedby={
                errors.employeeNumber
                  ? `${idPrefix}-number-error`
                  : undefined
              }
              className={cn("h-10", isEditing && "bg-muted")}
              placeholder="e.g. EMP-001"
            />
            {isEditing && (
              <p className="text-xs text-muted-foreground">
                Employee number cannot be changed.
              </p>
            )}
            <FieldError
              id={`${idPrefix}-number-error`}
              message={errors.employeeNumber?.message}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-first-name`}>
              First name{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id={`${idPrefix}-first-name`}
              {...register("firstName")}
              aria-required="true"
              aria-invalid={Boolean(errors.firstName)}
              aria-describedby={
                errors.firstName
                  ? `${idPrefix}-first-name-error`
                  : undefined
              }
              className="h-10"
              placeholder="Enter first name"
            />
            <FieldError
              id={`${idPrefix}-first-name-error`}
              message={errors.firstName?.message}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-middle-name`}>
              Middle name{" "}
              <span className="text-xs font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <Input
              id={`${idPrefix}-middle-name`}
              {...register("middleName")}
              aria-invalid={Boolean(errors.middleName)}
              aria-describedby={
                errors.middleName
                  ? `${idPrefix}-middle-name-error`
                  : undefined
              }
              className="h-10"
              placeholder="Enter middle name"
            />
            <FieldError
              id={`${idPrefix}-middle-name-error`}
              message={errors.middleName?.message}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-last-name`}>
              Last name{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id={`${idPrefix}-last-name`}
              {...register("lastName")}
              aria-required="true"
              aria-invalid={Boolean(errors.lastName)}
              aria-describedby={
                errors.lastName ? `${idPrefix}-last-name-error` : undefined
              }
              className="h-10"
              placeholder="Enter last name"
            />
            <FieldError
              id={`${idPrefix}-last-name-error`}
              message={errors.lastName?.message}
            />
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-foreground">
          Profile picture and signature
        </legend>

        <div className="grid min-w-0 gap-5 sm:grid-cols-2">
          <EmployeeImagePicker
            idPrefix={idPrefix}
            label="Profile picture"
            description="Shown as the employee avatar."
            kind="profile-picture"
            employeeId={employee?.id}
            hasExistingImage={employee?.hasProfilePicture}
            existingImageUpdatedAt={employee?.profilePictureUpdatedAtUtc}
            selectedFile={profilePictureFile}
            removeExisting={removeProfilePicture}
            onSelectFile={setProfilePictureFile}
            onRemoveExistingChange={setRemoveProfilePicture}
          />

          <EmployeeImagePicker
            idPrefix={idPrefix}
            label="Signature"
            description="Used to identify the employee on documents."
            kind="signature-image"
            variant="signature"
            employeeId={employee?.id}
            hasExistingImage={employee?.hasSignatureImage}
            existingImageUpdatedAt={employee?.signatureImageUpdatedAtUtc}
            selectedFile={signatureImageFile}
            removeExisting={removeSignatureImage}
            onSelectFile={setSignatureImageFile}
            onRemoveExistingChange={setRemoveSignatureImage}
          />
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-foreground">
          Employment information
        </legend>

        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-department`}>
              Department{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <select
              id={`${idPrefix}-department`}
              {...register("departmentId")}
              className={selectClassName}
              disabled={optionsLoading || departmentsQuery.isError}
              aria-required="true"
              aria-invalid={Boolean(errors.departmentId)}
              aria-describedby={
                errors.departmentId
                  ? `${idPrefix}-department-error`
                  : undefined
              }
            >
              <option value="">Select a department</option>
              {departmentOptions.map((department) => (
                <option
                  key={department.id}
                  value={department.id}
                  disabled={!department.isActive}
                >
                  {department.code} — {department.name}
                  {!department.isActive ? " (Inactive)" : ""}
                </option>
              ))}
            </select>
            {departmentsQuery.isPending && (
              <p className="text-xs text-muted-foreground">
                Loading departments...
              </p>
            )}
            {departmentError && (
              <div className="flex flex-wrap items-center gap-2">
                <p role="alert" className={errorClassName}>
                  {departmentError}
                </p>
                <button
                  type="button"
                  onClick={() => void departmentsQuery.refetch()}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Try again
                </button>
              </div>
            )}
            <FieldError
              id={`${idPrefix}-department-error`}
              message={errors.departmentId?.message}
            />
            {!departmentsQuery.isPending &&
              !departmentsQuery.isError &&
              !hasSelectableDepartment && (
                <p role="alert" className={errorClassName}>
                  No active departments are available. Activate a department
                  before saving an employee.
                </p>
              )}
            {selectedDepartmentIsInactive && (
              <p className="text-xs text-amber-700 dark:text-amber-400">
                The selected department is inactive. Choose an active
                department to save changes.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-position`}>
              Position{" "}
              <span className="text-xs font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <select
              id={`${idPrefix}-position`}
              {...register("positionId")}
              className={selectClassName}
              disabled={optionsLoading || positionsQuery.isError}
              aria-invalid={Boolean(errors.positionId)}
              aria-describedby={
                errors.positionId
                  ? `${idPrefix}-position-error`
                  : undefined
              }
            >
              <option value="">No position</option>
              {positionOptions.map((position) => (
                <option
                  key={position.id}
                  value={position.id}
                  disabled={!position.isActive}
                >
                  {position.code} — {position.name}
                  {!position.isActive ? " (Inactive)" : ""}
                </option>
              ))}
            </select>
            {positionsQuery.isPending && (
              <p className="text-xs text-muted-foreground">
                Loading positions...
              </p>
            )}
            {positionError && (
              <div className="flex flex-wrap items-center gap-2">
                <p role="alert" className={errorClassName}>
                  {positionError}
                </p>
                <button
                  type="button"
                  onClick={() => void positionsQuery.refetch()}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Try again
                </button>
              </div>
            )}
            <FieldError
              id={`${idPrefix}-position-error`}
              message={errors.positionId?.message}
            />
            {!positionsQuery.isPending &&
              !positionsQuery.isError &&
              !hasSelectablePosition && (
                <p className="text-xs text-muted-foreground">
                  No active positions are available. The employee can be saved
                  without a position.
                </p>
              )}
            {selectedPositionIsInactive && (
              <p className="text-xs text-amber-700 dark:text-amber-400">
                The selected position is inactive. Choose an active position or
                clear it to save changes.
              </p>
            )}
          </div>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-foreground">
          Contact information
        </legend>

        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-work-email`}>
              Work email{" "}
              <span className="text-xs font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <Input
              id={`${idPrefix}-work-email`}
              type="email"
              {...register("workEmail")}
              aria-invalid={Boolean(errors.workEmail)}
              aria-describedby={
                errors.workEmail
                  ? `${idPrefix}-work-email-error`
                  : undefined
              }
              className="h-10"
              placeholder="employee@company.com"
            />
            <FieldError
              id={`${idPrefix}-work-email-error`}
              message={errors.workEmail?.message}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-contact-number`}>
              Contact number{" "}
              <span className="text-xs font-normal text-muted-foreground">
                (optional)
              </span>
            </Label>
            <Input
              id={`${idPrefix}-contact-number`}
              type="tel"
              {...register("contactNumber")}
              aria-invalid={Boolean(errors.contactNumber)}
              aria-describedby={
                errors.contactNumber
                  ? `${idPrefix}-contact-number-error`
                  : undefined
              }
              className="h-10"
              placeholder="09123456789"
            />
            <FieldError
              id={`${idPrefix}-contact-number-error`}
              message={errors.contactNumber?.message}
            />
          </div>
        </div>
      </fieldset>

      {formError && (
        <div
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {formError}
        </div>
      )}

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isBusy}
          className="h-10 px-4"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={
            isBusy ||
            optionsLoading ||
            optionsError ||
            !hasSelectableDepartment ||
            selectedDepartmentIsInactive ||
            selectedPositionIsInactive
          }
          className="h-10 px-4"
        >
          {isBusy
            ? isEditing
              ? "Saving..."
              : "Creating..."
            : isEditing
              ? "Save changes"
              : "Create employee"}
        </Button>
      </DialogFooter>
    </form>
  );
}
