import { useEffect } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  createGroup,
  updateGroup,
  type CreateGroupRequest,
} from "@/features/organization/groups/api/group-api";
import { groupsQueryKey } from "@/features/organization/groups/hooks/use-groups";
import {
  groupSchema,
  type GroupFormValues,
} from "@/features/organization/groups/schemas/group-schema";
import type { Group } from "@/features/organization/groups/types/group";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type GroupFormProps = {
  group?: Group;
  onSuccess: () => void;
  onCancel: () => void;
};

const errorClassName = "text-sm text-destructive";

function getErrorMessage(error: unknown, isEditing: boolean) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This group could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return `You do not have permission to ${
        isEditing ? "update" : "create"
      } groups.`;
    }

    return error.message;
  }

  return `Unable to ${isEditing ? "update" : "create"} the group. Please try again.`;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;

  return (
    <p id={id} role="alert" className={errorClassName}>
      {message}
    </p>
  );
}

export default function GroupForm({
  group,
  onSuccess,
  onCancel,
}: GroupFormProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(group);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<GroupFormValues>({
    resolver: zodResolver(groupSchema),
    defaultValues: {
      code: group?.code ?? "",
      name: group?.name ?? "",
    },
  });

  const saveMutation = useMutation({
    mutationFn: (values: GroupFormValues) => {
      const request: CreateGroupRequest = {
        code: values.code.trim().toUpperCase(),
        name: values.name.trim(),
      };

      if (group) {
        return updateGroup(group.id, request);
      }

      return createGroup(request);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: groupsQueryKey,
      });

      onSuccess();
    },
  });

  const onSubmit: SubmitHandler<GroupFormValues> = (values) => {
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

  const isBusy = saveMutation.isPending || isSubmitting;
  const formError = saveMutation.isError
    ? getErrorMessage(saveMutation.error, isEditing)
    : "";

  const idPrefix = isEditing ? "edit-group" : "create-group";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-foreground">
          Group information
        </legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-code`}>
              Group code{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id={`${idPrefix}-code`}
              {...register("code")}
              autoCapitalize="characters"
              autoComplete="off"
              aria-required="true"
              aria-invalid={Boolean(errors.code)}
              aria-describedby={
                errors.code ? `${idPrefix}-code-error` : `${idPrefix}-code-hint`
              }
              className="h-10"
              placeholder="e.g. BAC"
            />
            <p
              id={`${idPrefix}-code-hint`}
              className="text-xs text-muted-foreground"
            >
              Codes are saved in uppercase. Leading and trailing spaces are
              removed.
            </p>
            <FieldError
              id={`${idPrefix}-code-error`}
              message={errors.code?.message}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-name`}>
              Group name{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id={`${idPrefix}-name`}
              {...register("name")}
              aria-required="true"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={
                errors.name ? `${idPrefix}-name-error` : undefined
              }
              className="h-10"
              placeholder="e.g. Bids and Awards Committee"
            />
            <FieldError
              id={`${idPrefix}-name-error`}
              message={errors.name?.message}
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
        <Button type="submit" disabled={isBusy} className="h-10 px-4">
          {isBusy
            ? isEditing
              ? "Saving..."
              : "Creating..."
            : isEditing
              ? "Save changes"
              : "Create group"}
        </Button>
      </DialogFooter>
    </form>
  );
}
