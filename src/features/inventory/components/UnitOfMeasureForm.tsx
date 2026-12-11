import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { CircleAlert } from "lucide-react";
import { useForm, type SubmitHandler } from "react-hook-form";

import {
  createUnitOfMeasure,
  updateUnitOfMeasure,
} from "@/features/inventory/api/inventory-api";
import { unitsOfMeasureQueryKey } from "@/features/inventory/hooks/use-units-of-measure";
import {
  unitOfMeasureSchema,
  type UnitOfMeasureFormValues,
} from "@/features/inventory/schemas/unit-of-measure-schema";
import type { UnitOfMeasure } from "@/features/inventory/types/unit-of-measure";
import { getInventoryErrorMessage } from "@/features/inventory/utils/errors";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type UnitOfMeasureFormProps = {
  unit?: UnitOfMeasure;
  onCancel: () => void;
  onSuccess: () => void;
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;

  return (
    <p role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}

export default function UnitOfMeasureForm({
  unit,
  onCancel,
  onSuccess,
}: UnitOfMeasureFormProps) {
  const queryClient = useQueryClient();
  const isEditing = Boolean(unit);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<UnitOfMeasureFormValues>({
    resolver: zodResolver(unitOfMeasureSchema),
    defaultValues: {
      code: unit?.code ?? "",
      name: unit?.name ?? "",
    },
  });

  const saveMutation = useMutation({
    mutationFn: (values: UnitOfMeasureFormValues) => {
      const name = values.name.trim();

      if (unit) {
        return updateUnitOfMeasure(unit.id, { name });
      }

      return createUnitOfMeasure({
        code: values.code.trim().toUpperCase(),
        name,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: unitsOfMeasureQueryKey,
      });

      onSuccess();
    },
  });

  const onSubmit: SubmitHandler<UnitOfMeasureFormValues> = (values) => {
    saveMutation.mutate(values);
  };

  const isBusy = saveMutation.isPending || isSubmitting;
  const formError = saveMutation.isError
    ? getInventoryErrorMessage(
        saveMutation.error,
        `Unable to ${isEditing ? "update" : "create"} the unit of measure.`,
      )
    : "";

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="unit-of-measure-code">
            Unit code{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="unit-of-measure-code"
            {...register("code")}
            readOnly={isEditing}
            autoCapitalize="characters"
            autoComplete="off"
            aria-required="true"
            aria-readonly={isEditing}
            aria-invalid={Boolean(errors.code)}
            className={
              isEditing
                ? "h-10 bg-muted text-muted-foreground"
                : "h-10 uppercase"
            }
            placeholder="e.g. PCS"
          />
          <p className="text-xs text-muted-foreground">
            {isEditing
              ? "The code cannot be changed after creation."
              : "Codes are saved in uppercase, e.g. PCS or KG."}
          </p>
          <FieldError message={errors.code?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="unit-of-measure-name">
            Unit name{" "}
            <span className="text-destructive" aria-hidden="true">
              *
            </span>
          </Label>
          <Input
            id="unit-of-measure-name"
            {...register("name")}
            autoComplete="off"
            aria-required="true"
            aria-invalid={Boolean(errors.name)}
            className="h-10"
            placeholder="e.g. Pieces"
          />
          <FieldError message={errors.name?.message} />
        </div>
      </div>

      <p className="text-xs text-muted-foreground">
        Unit codes must be unique. The backend validates duplicate codes and
        invalid values.
      </p>

      {formError && (
        <div
          role="alert"
          className="flex gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <CircleAlert
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>{formError}</span>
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
              : "Create unit"}
        </Button>
      </DialogFooter>
    </form>
  );
}
