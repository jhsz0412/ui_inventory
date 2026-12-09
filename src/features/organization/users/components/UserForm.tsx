import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  createUser,
  updateUser,
  type CreateUserRequest,
  type UpdateUserRequest,
} from "@/features/organization/users/api/user-api";
import { useEmployees } from "@/features/organization/employees/hooks/use-employees";
import { usersQueryKey } from "@/features/organization/users/hooks/use-users";
import {
  createUserSchema,
  updateUserSchema,
} from "@/features/organization/users/schemas/user-schema";
import type { User } from "@/features/organization/users/types/user";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type UserFormProps = {
  user?: User;
  onSuccess: () => void;
  onCancel: () => void;
};

const selectClassName =
  "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20";

const errorClassName = "text-sm text-destructive";

function getErrorMessage(error: unknown, isEditing: boolean) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This user could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return `You do not have permission to ${
        isEditing ? "update" : "create"
      } users.`;
    }

    if (error.status === 409) {
      return error.message;
    }

    return error.message;
  }

  return `Unable to ${isEditing ? "update" : "create"} the user. Please try again.`;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;

  return (
    <p id={id} role="alert" className={errorClassName}>
      {message}
    </p>
  );
}

export default function UserForm({
  user,
  onSuccess,
  onCancel,
}: UserFormProps) {
  const queryClient = useQueryClient();
  const employeesQuery = useEmployees();
  const isEditing = Boolean(user);

  const schema = isEditing ? updateUserSchema : createUserSchema;

  const form = useForm<{
    employeeId: string;
    userName: string;
    email: string;
    password?: string;
  }>({
    resolver: zodResolver(schema as never),
    defaultValues: {
      employeeId: user?.employeeId ?? "",
      userName: user?.userName ?? "",
      email: user?.email ?? "",
      ...(!isEditing && { password: "" }),
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const saveMutation = useMutation({
    mutationFn: (values: {
      employeeId: string;
      userName: string;
      email: string;
      password?: string;
    }) => {
      const request: CreateUserRequest = {
        employeeId: values.employeeId,
        userName: values.userName.trim(),
        email: values.email.trim(),
        password: values.password ?? "",
      };

      if (user) {
        const updateRequest: UpdateUserRequest = {
          employeeId: values.employeeId,
          userName: values.userName.trim(),
          email: values.email.trim(),
        };
        return updateUser(user.id, updateRequest);
      }

      return createUser(request);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: usersQueryKey,
      });

      onSuccess();
    },
  });

  const onSubmit = (values: {
    employeeId: string;
    userName: string;
    email: string;
    password?: string;
  }) => {
    saveMutation.mutate(values);
  };

  const { reset: resetSaveMutation } = saveMutation;

  useEffect(() => {
    if (!saveMutation.isError) return;

    const timeoutId = window.setTimeout(() => {
      resetSaveMutation();
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, [saveMutation.isError, resetSaveMutation]);

  const employeeOptions = useMemo(() => {
    return (employeesQuery.data ?? [])
      .filter(
        (employee) =>
          employee.isActive || employee.id === user?.employeeId,
      )
      .sort((left, right) => {
        const leftName = `${left.lastName}, ${left.firstName}`;
        const rightName = `${right.lastName}, ${right.firstName}`;
        return leftName.localeCompare(rightName);
      });
  }, [employeesQuery.data, user?.employeeId]);

  const optionsLoading = employeesQuery.isPending;
  const optionsError = employeesQuery.isError;
  const isBusy = saveMutation.isPending || isSubmitting;

  const employeeError = employeesQuery.isError
    ? employeesQuery.error instanceof ApiError
      ? employeesQuery.error.message
      : "Unable to load employees."
    : "";

  const formError = saveMutation.isError
    ? getErrorMessage(saveMutation.error, isEditing)
    : "";

  const idPrefix = isEditing ? "edit-user" : "create-user";

  const hasSelectableEmployee = employeeOptions.some(
    (employee) => employee.isActive,
  );

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-foreground">
          User information
        </legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-employee`}>
              Employee{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <select
              id={`${idPrefix}-employee`}
              {...register("employeeId")}
              className={selectClassName}
              disabled={optionsLoading || employeesQuery.isError}
              aria-required="true"
              aria-invalid={Boolean(errors.employeeId)}
              aria-describedby={
                errors.employeeId
                  ? `${idPrefix}-employee-error`
                  : undefined
              }
            >
              <option value="">Select an employee</option>
              {employeeOptions.map((employee) => (
                <option
                  key={employee.id}
                  value={employee.id}
                  disabled={!employee.isActive}
                >
                  {employee.employeeNumber} —
                  {employee.lastName}, {employee.firstName}
                  {!employee.isActive ? " (Inactive)" : ""}
                </option>
              ))}
            </select>
            {employeesQuery.isPending && (
              <p className="text-xs text-muted-foreground">
                Loading employees...
              </p>
            )}
            {employeeError && (
              <div className="flex flex-wrap items-center gap-2">
                <p role="alert" className={errorClassName}>
                  {employeeError}
                </p>
                <button
                  type="button"
                  onClick={() => void employeesQuery.refetch()}
                  className="text-sm font-medium text-primary hover:underline"
                >
                  Try again
                </button>
              </div>
            )}
            <FieldError
              id={`${idPrefix}-employee-error`}
              message={errors.employeeId?.message}
            />
            {!employeesQuery.isPending &&
              !employeesQuery.isError &&
              !hasSelectableEmployee && (
                <p role="alert" className={errorClassName}>
                  No active employees are available. Activate an employee
                  before creating a user account.
                </p>
              )}
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-username`}>
              Username{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id={`${idPrefix}-username`}
              {...register("userName")}
              autoComplete="off"
              aria-required="true"
              aria-invalid={Boolean(errors.userName)}
              aria-describedby={
                errors.userName ? `${idPrefix}-username-error` : undefined
              }
              className="h-10"
              placeholder="e.g. jdoe"
            />
            <FieldError
              id={`${idPrefix}-username-error`}
              message={errors.userName?.message}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-email`}>
              Email{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id={`${idPrefix}-email`}
              type="email"
              {...register("email")}
              aria-required="true"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={
                errors.email ? `${idPrefix}-email-error` : undefined
              }
              className="h-10"
              placeholder="jdoe@company.com"
            />
            <FieldError
              id={`${idPrefix}-email-error`}
              message={errors.email?.message}
            />
          </div>

          {!isEditing && (
            <div className="space-y-2">
              <Label htmlFor={`${idPrefix}-password`}>
                Initial password{" "}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              </Label>
              <Input
                id={`${idPrefix}-password`}
                type="password"
                {...register("password")}
                autoComplete="new-password"
                aria-required="true"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={
                  errors.password ? `${idPrefix}-password-error` : undefined
                }
                className="h-10"
                placeholder="••••••••••••"
              />
              <p
                id={`${idPrefix}-password-hint`}
                className="text-xs text-muted-foreground"
              >
                Must be between 12 and 128 characters.
              </p>
              <FieldError
                id={`${idPrefix}-password-error`}
                message={errors.password?.message}
              />
            </div>
          )}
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
          disabled={isBusy || optionsLoading || optionsError}
          className="h-10 px-4"
        >
          {isBusy
            ? isEditing
              ? "Saving..."
              : "Creating..."
            : isEditing
              ? "Save changes"
              : "Create user"}
        </Button>
      </DialogFooter>
    </form>
  );
}
