import { useEffect } from "react";
import { useForm, type SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  createPosition,
  updatePosition,
  type CreatePositionRequest,
} from "@/features/organization/positions/api/position-api";
import { positionsQueryKey } from "@/features/organization/positions/hooks/use-positions";
import {
  positionSchema,
  type PositionFormValues,
} from "@/features/organization/positions/schemas/position-schema";
import type { Position } from "@/features/organization/positions/types/position";
import { ApiError } from "@/services/api-error";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type PositionFormProps = {
  position?: Position;
  onSuccess: () => void;
  onCancel: () => void;
};

const errorClassName = "text-sm text-destructive";

function getErrorMessage(error: unknown, isEditing: boolean) {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return "This position could not be found. It may have been removed.";
    }

    if (error.status === 403) {
      return `You do not have permission to ${
        isEditing ? "update" : "create"
      } positions.`;
    }

    return error.message;
  }

  return `Unable to ${isEditing ? "update" : "create"} the position. Please try again.`;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;

  return (
    <p id={id} role="alert" className={errorClassName}>
      {message}
    </p>
  );
}

export default function PositionForm({
  position,
  onSuccess,
  onCancel,
}: PositionFormProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(position);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PositionFormValues>({
    resolver: zodResolver(positionSchema),
    defaultValues: {
      code: position?.code ?? "",
      name: position?.name ?? "",
    },
  });

  const saveMutation = useMutation({
    mutationFn: (values: PositionFormValues) => {
      const request: CreatePositionRequest = {
        code: values.code.trim(),
        name: values.name.trim(),
      };

      if (position) {
        return updatePosition(position.id, request);
      }

      return createPosition(request);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: positionsQueryKey,
      });

      onSuccess();
    },
  });

  const onSubmit: SubmitHandler<PositionFormValues> = (values) => {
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

  const idPrefix = isEditing ? "edit-position" : "create-position";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-foreground">
          Position information
        </legend>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-code`}>
              Position code{" "}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </Label>
            <Input
              id={`${idPrefix}-code`}
              {...register("code")}
              autoComplete="off"
              aria-required="true"
              aria-invalid={Boolean(errors.code)}
              aria-describedby={
                errors.code ? `${idPrefix}-code-error` : `${idPrefix}-code-hint`
              }
              className="h-10"
              placeholder="e.g. ACCOUNTANT"
            />
            <p
              id={`${idPrefix}-code-hint`}
              className="text-xs text-muted-foreground"
            >
              Leading and trailing spaces are removed.
            </p>
            <FieldError
              id={`${idPrefix}-code-error`}
              message={errors.code?.message}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${idPrefix}-name`}>
              Position name{" "}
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
              placeholder="e.g. Accountant"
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
              : "Create position"}
        </Button>
      </DialogFooter>
    </form>
  );
}
