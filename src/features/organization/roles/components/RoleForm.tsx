import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  createRole,
  updateRole,
  type CreateRoleRequest,
  type UpdateRoleRequest,
} from "@/features/organization/roles/api/role-api";
import { rolesQueryKey } from "@/features/organization/roles/hooks/use-roles";
import {
  roleSchema,
  type RoleFormValues,
} from "@/features/organization/roles/schemas/role-schema";
import type { Role } from "@/features/organization/roles/types/role";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type RoleFormProps = {
  role?: Role;
  onSuccess: () => void;
  onCancel: () => void;
};

const textareaClassName =
  "min-h-24 w-full rounded-lg border border-input bg-transparent px-2.5 py-2 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30";

const errorClassName = "text-sm text-destructive";

function getErrorMessage(error: unknown, isEditing: boolean) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Your session has expired. Please sign in again.";
    }

    if (error.status === 404) {
      return "This role could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return `You do not have permission to ${
        isEditing ? "update" : "create"
      } roles.`;
    }

    if (error.status === 400 || error.status === 409) {
      return error.message;
    }

    return error.message;
  }

  return `Unable to ${isEditing ? "update" : "create"} the role. Please try again.`;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;

  return (
    <p id={id} role="alert" className={errorClassName}>
      {message}
    </p>
  );
}

export default function RoleForm({ role, onSuccess, onCancel }: RoleFormProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(role);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RoleFormValues>({
    resolver: zodResolver(roleSchema),
    defaultValues: {
      name: role?.name ?? "",
      description: role?.description ?? "",
    },
  });

  const saveMutation = useMutation({
    mutationFn: (values: RoleFormValues) => {
      const request: CreateRoleRequest = {
        name: values.name.trim(),
        description: values.description.trim()
          ? values.description.trim()
          : null,
      };

      if (role) {
        const updateRequest: UpdateRoleRequest = request;
        return updateRole(role.id, updateRequest);
      }

      return createRole(request);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: rolesQueryKey });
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

  const isBusy = saveMutation.isPending || isSubmitting;

  const formError = saveMutation.isError
    ? getErrorMessage(saveMutation.error, isEditing)
    : "";

  const idPrefix = isEditing ? "edit-role" : "create-role";

  return (
    <form
      onSubmit={handleSubmit((values) => saveMutation.mutate(values))}
      className="space-y-6"
      noValidate
    >
      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-foreground">
          Role information
        </legend>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-name`}>
            Name{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id={`${idPrefix}-name`}
            {...register("name")}
            autoComplete="off"
            aria-required="true"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={
              errors.name ? `${idPrefix}-name-error` : undefined
            }
            className="h-10"
            placeholder="e.g. Inventory Manager"
          />
          <FieldError
            id={`${idPrefix}-name-error`}
            message={errors.name?.message}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-description`}>Description</Label>
          <textarea
            id={`${idPrefix}-description`}
            {...register("description")}
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description
                ? `${idPrefix}-description-error`
                : `${idPrefix}-description-hint`
            }
            className={textareaClassName}
            placeholder="Describe what this role is used for."
          />
          <p
            id={`${idPrefix}-description-hint`}
            className="text-xs text-muted-foreground"
          >
            Optional. Up to 500 characters.
          </p>
          <FieldError
            id={`${idPrefix}-description-error`}
            message={errors.description?.message}
          />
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
        <Button type="submit" disabled={isBusy} className="h-10 px-4">
          {isBusy
            ? isEditing
              ? "Saving..."
              : "Creating..."
            : isEditing
              ? "Save changes"
              : "Create role"}
        </Button>
      </DialogFooter>
    </form>
  );
}
