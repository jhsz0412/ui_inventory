import { useEffect, useState } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Eye, EyeOff, LoaderCircle, Lock } from "lucide-react";

import { changePassword } from "@/features/auth/api/auth-api";
import { changePasswordSchema } from "@/features/organization/users/schemas/change-password-schema";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ChangePasswordFormProps = {
  onClose: () => void;
  onSuccess: () => void;
};

const errorClassName = "text-sm text-destructive";

function getErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 0) {
      return "Unable to reach the server. Check your connection and try again.";
    }

    if (error.status === 400) {
      return error.message;
    }

    if (error.status === 401) {
      return "Your session is no longer valid. Please sign in again.";
    }

    if (error.status === 404) {
      return "Your user account could not be found.";
    }

    return error.message;
  }

  return "Unable to change your password. Please try again.";
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;

  return (
    <p id={id} role="alert" className={errorClassName}>
      {message}
    </p>
  );
}

export default function ChangePasswordForm({
  onClose,
  onSuccess,
}: ChangePasswordFormProps) {
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
  } = useForm<{
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: (values: {
      currentPassword: string;
      newPassword: string;
    }) =>
      changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    onSuccess: async () => {
      setSuccessMessage("Your password has been changed successfully.");
      reset({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      onSuccess();
    },
  });

  const onSubmit: SubmitHandler<{
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }> = (values) => {
    changePasswordMutation.mutate({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
    });
  };

  const { reset: resetSaveMutation } = changePasswordMutation;

  useEffect(() => {
    if (!changePasswordMutation.isError) return;

    const timeoutId = window.setTimeout(() => {
      resetSaveMutation();
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, [changePasswordMutation.isError, resetSaveMutation]);

  const isBusy = changePasswordMutation.isPending || isSubmitting;
  const formError = changePasswordMutation.isError
    ? getErrorMessage(changePasswordMutation.error)
    : "";

  useEffect(() => {
    if (!successMessage) return;

    const timeoutId = window.setTimeout(() => {
      setSuccessMessage("");
    }, 5000);

    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  const idPrefix = "change-password";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-foreground">
          Change password
        </legend>
        <p className="text-sm text-muted-foreground">
          Enter your current password and a new password to update your
          account.
        </p>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-current`}>
            Current password{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <div className="relative">
            <Input
              id={`${idPrefix}-current`}
              type={showCurrentPassword ? "text" : "password"}
              {...register("currentPassword")}
              autoComplete="current-password"
              aria-required="true"
              aria-invalid={Boolean(errors.currentPassword)}
              aria-describedby={
                errors.currentPassword
                  ? `${idPrefix}-current-error`
                  : `${idPrefix}-current-hint`
              }
              className="h-10 pr-10"
              placeholder="••••••••••••"
            />
            <button
              type="button"
              onClick={() => setShowCurrentPassword((prev) => !prev)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={showCurrentPassword ? "Hide password" : "Show password"}
            >
              {showCurrentPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <p
            id={`${idPrefix}-current-hint`}
            className="text-xs text-muted-foreground"
          >
            ••••••••••••
          </p>
          {errors.currentPassword && (
            <FieldError
              id={`${idPrefix}-current-error`}
              message={errors.currentPassword.message}
            />
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-new`}>
            New password{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <div className="relative">
            <Input
              id={`${idPrefix}-new`}
              type={showNewPassword ? "text" : "password"}
              {...register("newPassword")}
              autoComplete="new-password"
              aria-required="true"
              aria-invalid={Boolean(errors.newPassword)}
              aria-describedby={
                errors.newPassword
                  ? `${idPrefix}-new-error`
                  : `${idPrefix}-new-hint`
              }
              className="h-10 pr-10"
              placeholder="••••••••••••"
            />
            <button
              type="button"
              onClick={() => setShowNewPassword((prev) => !prev)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={showNewPassword ? "Hide password" : "Show password"}
            >
              {showNewPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <p
            id={`${idPrefix}-new-hint`}
            className="text-xs text-muted-foreground"
          >
            Must be between 12 and 128 characters.
          </p>
          {errors.newPassword && (
            <FieldError
              id={`${idPrefix}-new-error`}
              message={errors.newPassword.message}
            />
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-confirm`}>
            Confirm new password{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <div className="relative">
            <Input
              id={`${idPrefix}-confirm`}
              type={showConfirmPassword ? "text" : "password"}
              {...register("confirmPassword")}
              autoComplete="new-password"
              aria-required="true"
              aria-invalid={Boolean(errors.confirmPassword)}
              aria-describedby={
                errors.confirmPassword
                  ? `${idPrefix}-confirm-error`
                  : `${idPrefix}-confirm-hint`
              }
              className="h-10 pr-10"
              placeholder="••••••••••••"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
            >
              {showConfirmPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
          <p id={`${idPrefix}-confirm-hint`} className="text-xs text-muted-foreground">
            ••••••••••••
          </p>
          {errors.confirmPassword && (
            <FieldError
              id={`${idPrefix}-confirm-error`}
              message={errors.confirmPassword.message}
            />
          )}
        </div>
      </fieldset>

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      )}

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
          onClick={onClose}
          disabled={isBusy}
          className="h-10 px-4"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={isBusy}
          className="h-10 px-4"
        >
          {isBusy ? (
            <LoaderCircle className="size-4" aria-hidden="true" />
          ) : (
            "Change password"
          )}
        </Button>
      </DialogFooter>
    </form>
  );
}
